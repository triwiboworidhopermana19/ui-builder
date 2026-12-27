import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  connectDatePresets,
  connectDateRange,
} from '../assets/runtime/reporting/table-date-controls.ts'

function control(children = {}) {
  const attributes = new Map()
  return Object.assign(new EventTarget(), {
    value: '',
    disabled: true,
    hidden: true,
    textContent: '',
    querySelector: (selector) => children[selector] ?? null,
    getAttribute: (name) => attributes.get(name),
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: (name) => attributes.delete(name),
  })
}

function listen(target, type, callback) {
  target.addEventListener(type, callback)
}

function keys(target, key) {
  const event = new Event('keydown', { cancelable: true })
  Object.defineProperty(event, 'key', { value: key })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

test('exported date ranges report invalid dates and retain the last valid range', () => {
  const start = control()
  const end = control()
  const error = Object.assign(control(), { id: 'range-error' })
  const apply = control()
  const clear = control()
  const picker = control({
    '[data-range-start]': start,
    '[data-range-end]': end,
    '[data-range-error]': error,
    '[data-range-apply]': apply,
    '[data-range-clear]': clear,
  })
  picker.setAttribute('disabled', '')
  const applied = []

  assert.equal(
    connectDateRange(control(), listen, () => {}),
    undefined,
  )
  const range = connectDateRange(picker, listen, (...dates) => applied.push(dates))
  range.initialize()
  assert.deepEqual(applied, [['', '']])
  assert.equal(picker.getAttribute('disabled'), undefined)

  apply.dispatchEvent(new Event('click'))
  assert.equal(error.hidden, false)
  assert.equal(error.textContent, 'Enter a start date and an end date.')
  assert.equal(start.getAttribute('aria-invalid'), 'true')
  assert.equal(end.getAttribute('aria-describedby'), error.id)

  start.value = '2027-01-03'
  end.value = '2027-01-02'
  end.dispatchEvent(new Event('input'))
  assert.equal(error.hidden, true)
  assert.equal(end.getAttribute('aria-describedby'), undefined)
  assert.equal(keys(end, 'Tab'), false)
  assert.equal(keys(end, 'Enter'), true)
  assert.equal(error.textContent, 'End date must be on or after start date.')
  assert.deepEqual(applied, [['', '']])

  end.value = '2027-01-04'
  assert.equal(keys(end, 'Enter'), true)
  assert.equal(error.hidden, true)
  assert.deepEqual(applied.at(-1), ['2027-01-03', '2027-01-04'])

  clear.dispatchEvent(new Event('click'))
  assert.equal(start.value, '')
  assert.equal(end.value, '')
  assert.deepEqual(applied.at(-1), ['', ''])
})

test('exported presets use the project time zone and keep custom edits pending until apply', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-27T18:00:00Z') })
  const select = Object.assign(control(), { value: 'week' })
  const input = control()
  const button = control()
  const custom = control({ input, button })
  const picker = Object.assign(control({ select, '.table-date-filter-custom': custom }), {
    dataset: { dateTimeZone: 'Asia/Jakarta' },
  })
  const applied = []

  assert.equal(
    connectDatePresets(control(), listen, () => {}),
    undefined,
  )
  const presets = connectDatePresets(picker, listen, (...dates) => applied.push(dates))
  presets.initialize()
  assert.equal(select.disabled, false)
  assert.equal(custom.hidden, true)
  assert.deepEqual(applied, [['2026-12-28', '2027-01-04']])

  select.value = 'custom'
  select.dispatchEvent(new Event('change'))
  assert.equal(custom.hidden, false)
  assert.equal(input.value, '2027-01-04')
  input.value = ''
  input.dispatchEvent(new Event('input'))
  assert.equal(button.disabled, true)
  assert.equal(keys(input, 'Enter'), true)
  assert.equal(applied.length, 1)

  input.value = '2026-12-30'
  input.dispatchEvent(new Event('input'))
  assert.equal(button.disabled, false)
  assert.equal(applied.length, 1)
  button.dispatchEvent(new Event('click'))
  assert.deepEqual(applied.at(-1), ['2026-12-28', '2026-12-30'])

  presets.clear()
  assert.equal(select.value, 'any')
  assert.equal(custom.hidden, true)
  assert.equal(input.value, '')
})

test('exported weekly presets also work when the custom editor is omitted', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-31T12:00:00Z') })
  const select = Object.assign(control(), { value: 'three-weeks' })
  const picker = Object.assign(control({ select }), { dataset: {} })
  const applied = []
  const presets = connectDatePresets(picker, listen, (...dates) => applied.push(dates))
  presets.initialize()
  assert.deepEqual(applied, [['2026-12-31', '2027-01-21']])

  presets.clear()
  select.dispatchEvent(new Event('change'))
  assert.deepEqual(applied.at(-1), ['2026-12-31', ''])
})
