import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createDeliveryLocationStore,
  deliveryLocationLabel,
} from '@ui-builder/commerce/deliveryFields'
import { mountDeliveryLocations } from '../assets/runtime/shopping-bag/delivery-location.ts'

class Input {
  value = ''
}

function installGlobal(testContext, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
  testContext.after(() => {
    if (original) {
      Object.defineProperty(globalThis, name, original)
    } else {
      delete globalThis[name]
    }
  })
}

function widget(selectors = {}) {
  return Object.assign(new EventTarget(), {
    querySelector: (selector) => selectors[selector] ?? null,
  })
}

test('delivery location initializes checkout and preserves fields shoppers already edited', (t) => {
  const browser = new EventTarget()
  const storage = new Map()
  installGlobal(t, 'window', browser)
  installGlobal(t, 'HTMLInputElement', Input)
  installGlobal(t, 'sessionStorage', {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  })
  installGlobal(
    t,
    'FormData',
    class {
      constructor(form) {
        return form.readFields()
      }
    },
  )

  const view = { textContent: '', hidden: true }
  const clear = widget()
  const cancel = widget()
  const trigger = Object.assign(widget(), {
    disabled: true,
    focus: t.mock.fn(),
  })
  const draft = { city: new Input(), postalCode: new Input() }
  const form = Object.assign(
    widget({ '[data-location-clear]': clear, '[data-location-cancel]': cancel }),
    {
      elements: { namedItem: (key) => draft[key] },
      readFields() {
        return Object.entries(draft).map(([key, input]) => [key, input.value])
      },
    },
  )
  const dialog = Object.assign(widget({ '[data-location-editor]': form }), {
    showModal: t.mock.fn(),
    close() {
      this.dispatchEvent(new Event('close'))
    },
  })
  const block = widget({
    '[data-location-open]': trigger,
    '[data-location-selection]': view,
    '[data-location-clear]': clear,
    dialog,
  })
  const checkoutFields = { city: new Input(), postalCode: new Input() }
  const checkout = { elements: { namedItem: (key) => checkoutFields[key] } }
  const store = createDeliveryLocationStore('shop-test')
  store.write({ city: 'Portland', postalCode: '97201' })

  const content = {
    '[data-delivery-location]': [widget(), block],
    'form[data-checkout-form]': [checkout],
  }
  mountDeliveryLocations(
    {
      root: widget(),
      list: (_, selector) => content[selector] ?? [],
      listen: (target, name, listener) => target.addEventListener(name, listener),
      inputs: {
        deliveryLocation: {
          createStore: createDeliveryLocationStore,
          label: deliveryLocationLabel,
        },
      },
    },
    'shop-test',
  )

  assert.equal(trigger.disabled, false)
  assert.equal(view.textContent, 'Portland, 97201')
  assert.equal(checkoutFields.city.value, 'Portland')
  assert.equal(checkoutFields.postalCode.value, '97201')

  checkoutFields.city.value = 'A manually entered city'
  trigger.dispatchEvent(new Event('click'))
  assert.equal(dialog.showModal.mock.callCount(), 1)
  assert.equal(draft.city.value, 'Portland')
  draft.city.value = 'Beaverton'
  draft.postalCode.value = '97005'
  const submit = new Event('submit', { cancelable: true })
  form.dispatchEvent(submit)

  assert.equal(submit.defaultPrevented, true)
  assert.deepEqual(store.read(), { city: 'Beaverton', postalCode: '97005' })
  assert.equal(view.textContent, 'Beaverton, 97005')
  assert.equal(checkoutFields.city.value, 'A manually entered city')
  assert.equal(checkoutFields.postalCode.value, '97005')
  assert.equal(trigger.focus.mock.callCount(), 1)

  trigger.dispatchEvent(new Event('click'))
  draft.city.value = 'Uncommitted city'
  cancel.dispatchEvent(new Event('click'))
  assert.equal(view.textContent, 'Beaverton, 97005')

  clear.dispatchEvent(new Event('click'))
  assert.deepEqual(store.read(), { city: '', postalCode: '' })
  assert.equal(view.hidden, true)
  assert.equal(clear.hidden, true)
  assert.equal(checkoutFields.city.value, 'A manually entered city')
  assert.equal(checkoutFields.postalCode.value, '')

  store.write({ postalCode: '97006' })
  browser.dispatchEvent(new Event('pageshow'))
  assert.equal(view.textContent, '97006')
  assert.equal(checkoutFields.postalCode.value, '97006')
})
