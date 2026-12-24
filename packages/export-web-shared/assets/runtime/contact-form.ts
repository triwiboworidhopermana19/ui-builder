import type { RuntimeContext } from './types.ts'

export default function mountContactForm({ root, list, listen }: RuntimeContext) {
  for (const form of list<HTMLFormElement>(root, 'form[data-contact-form]')) {
    const fields = form.querySelector('fieldset')
    const status = form.querySelector('[role="status"]')

    if (!fields || !status) {
      continue
    }

    listen(form, 'submit', (event) => {
      event.preventDefault()
      form.reset()
      status.textContent = form.dataset.contactForm ?? ''
    })
    listen(form, 'input', () => {
      status.textContent = ''
    })
    fields.disabled = false
  }
}
