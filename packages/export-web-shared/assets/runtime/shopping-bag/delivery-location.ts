import type { DeliveryLocation, RuntimeContext } from '../types.ts'

const locationKeys = ['city', 'postalCode'] as const

export function mountDeliveryLocations(
  { root, list, listen, inputs }: RuntimeContext,
  key: string,
) {
  const locationBlocks = list(root, '[data-delivery-location]')
  const checkouts = list<HTMLFormElement>(root, 'form[data-checkout-form]')
  if (!locationBlocks.length && !checkouts.length) return

  const location = inputs.deliveryLocation.createStore(key)
  let applied: DeliveryLocation = { city: '', postalCode: '' }

  function update(selection: DeliveryLocation) {
    const label = inputs.deliveryLocation.label(selection)

    for (const block of locationBlocks) {
      const value = block.querySelector<HTMLElement>('[data-location-selection]')
      if (value) {
        value.textContent = label
        value.hidden = !label
      }

      const clear = block.querySelector<HTMLElement>('[data-location-clear]')
      if (clear) clear.hidden = !label
    }

    for (const checkout of checkouts) {
      for (const field of locationKeys) {
        const input = checkout.elements.namedItem(field)
        if (input instanceof HTMLInputElement && input.value === applied[field]) {
          input.value = selection[field]
        }
      }
    }

    applied = selection
  }

  for (const block of locationBlocks) {
    const trigger = block.querySelector<HTMLButtonElement>('[data-location-open]')
    const dialog = block.querySelector('dialog')
    const form = dialog?.querySelector<HTMLFormElement>('[data-location-editor]')
    const clear = form?.querySelector('[data-location-clear]')
    const cancel = form?.querySelector('[data-location-cancel]')

    if (!trigger || !dialog || !form || !clear || !cancel) continue

    trigger.disabled = false

    function save(input: unknown) {
      const selected = location.write(input)
      if (selected) {
        update(selected)
        dialog?.close()
      }
    }

    listen(trigger, 'click', () => {
      for (const field of locationKeys) {
        const input = form.elements.namedItem(field)
        if (input instanceof HTMLInputElement) input.value = applied[field]
      }
      dialog.showModal()
    })
    listen(form, 'submit', (event) => {
      event.preventDefault()
      save(Object.fromEntries(new FormData(form)))
    })
    listen(cancel, 'click', () => dialog.close())
    listen(clear, 'click', () => save({}))
    listen(dialog, 'close', () => trigger.focus({ preventScroll: true }))
  }

  listen(window, 'pageshow', () => update(location.read()))
  update(location.read())
}
