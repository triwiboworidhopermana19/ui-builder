import { calendarDate, tableDateCutoff, tableDateRangeError } from '../support.ts'
import type { RuntimeContext } from '../types.ts'

type Listen = RuntimeContext['listen']
type ApplyRange = (from: string, through: string) => void

function onEnter(input: HTMLInputElement, listen: Listen, apply: () => void) {
  listen(input, 'keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      apply()
    }
  })
}

function connectCustomDate(picker: HTMLElement, listen: Listen, apply: (date: string) => void) {
  const custom = picker.querySelector<HTMLElement>('.table-date-filter-custom')
  const input = custom?.querySelector('input')
  const button = custom?.querySelector('button')
  if (!custom || !input || !button) {
    return
  }

  listen(input, 'input', () => {
    button.disabled = !input.value
  })
  onEnter(input, listen, () => apply(input.value))
  listen(button, 'click', () => apply(input.value))

  return (show: boolean, date = '') => {
    custom.hidden = !show
    input.value = date
    button.disabled = !date
  }
}

export function connectDatePresets(picker: HTMLElement, listen: Listen, apply: ApplyRange) {
  const select = picker.querySelector('select')
  if (!select) {
    return
  }

  let through = ''
  const today = () => calendarDate(picker.dataset.dateTimeZone)
  const showCustom = connectCustomDate(picker, listen, (date) => {
    if (date) {
      through = date
      apply(today(), through)
    }
  })

  function selectMode() {
    const custom = select?.value === 'custom'
    showCustom?.(custom, through)
    if (select && !custom) {
      const from = today()
      through = tableDateCutoff(from, select.value)
      apply(from, through)
    }
  }

  select.disabled = false
  listen(select, 'change', selectMode)
  return {
    initialize: selectMode,
    clear: () => {
      select.value = 'any'
      showCustom?.(false)
      through = ''
    },
  }
}

export function connectDateRange(picker: HTMLElement, listen: Listen, apply: ApplyRange) {
  const start = picker.querySelector<HTMLInputElement>('[data-range-start]')
  const end = picker.querySelector<HTMLInputElement>('[data-range-end]')
  const error = picker.querySelector<HTMLElement>('[data-range-error]')
  const applyButton = picker.querySelector('[data-range-apply]')
  const clearButton = picker.querySelector('[data-range-clear]')
  if (!start || !end || !error || !applyButton || !clearButton) {
    return
  }

  const showError = (message = '') => {
    error.textContent = message
    error.hidden = !message
    for (const input of [start, end]) {
      if (message) {
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', error.id)
      } else {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
      }
    }
  }

  const applyRange = () => {
    const message = tableDateRangeError(start.value, end.value)
    showError(message)
    if (!message) {
      apply(start.value, end.value)
    }
  }

  const clear = () => {
    start.value = ''
    end.value = ''
    showError()
  }

  for (const input of [start, end]) {
    listen(input, 'input', () => showError())
    onEnter(input, listen, applyRange)
  }

  listen(applyButton, 'click', applyRange)
  listen(clearButton, 'click', () => {
    clear()
    apply('', '')
  })
  picker.removeAttribute('disabled')
  return { clear, initialize: () => apply('', '') }
}
