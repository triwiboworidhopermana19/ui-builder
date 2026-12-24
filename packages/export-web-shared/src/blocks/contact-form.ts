import { contactFormCopy, type BlockProps } from '@ui-builder/core/componentDefinitions'
import { element as el } from '../markup.ts'

export function renderContactForm({ text, description, contactLanguage }: BlockProps) {
  const copy = contactFormCopy[contactLanguage ?? 'en']
  const title = text || copy.title

  return el(
    'form',
    { class: 'contact-form', 'aria-label': title, 'data-contact-form': copy.confirmation },
    el('h2', {}, title),
    description && el('p', { class: 'contact-form-intro' }, description),
    el('p', { class: 'contact-form-note' }, copy.note),
    el(
      'fieldset',
      { disabled: true },
      el(
        'label',
        {},
        copy.name,
        el('input', {
          type: 'text',
          name: 'name',
          autocomplete: 'name',
          maxlength: 120,
          required: true,
        }),
      ),
      el(
        'label',
        {},
        copy.email,
        el('input', {
          type: 'email',
          name: 'email',
          autocomplete: 'email',
          maxlength: 254,
          required: true,
        }),
      ),
      el(
        'label',
        { class: 'contact-form-message' },
        copy.message,
        el('textarea', { name: 'message', rows: 4, maxlength: 2000, required: true }),
      ),
      el('button', { type: 'submit' }, copy.submit),
    ),
    el('p', { class: 'contact-form-status', role: 'status' }),
  )
}
