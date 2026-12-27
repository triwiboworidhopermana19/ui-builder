import { deliveryLocationFields } from '@ui-builder/commerce/deliveryFields'
import { element as el } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'

export function renderDeliveryLocation(renderer: ExportRenderer, id: string, text: string) {
  const label = text.trim() || 'Delivery location'
  const dialogId = 'delivery-location-' + id

  return el(
    'div',
    { class: 'delivery-location', 'data-delivery-location': '' },
    el(
      'button',
      {
        class: 'delivery-location-trigger',
        type: 'button',
        'aria-haspopup': 'dialog',
        'aria-controls': dialogId,
        'data-location-open': '',
        disabled: true,
      },
      renderer.icon('map-pin'),
      el(
        'span',
        { class: 'delivery-location-label' },
        label,
        el('strong', { 'data-location-selection': '', hidden: true }),
      ),
    ),
    el(
      'dialog',
      { id: dialogId, class: 'delivery-location-dialog', 'aria-label': label },
      el(
        'form',
        { 'data-location-editor': '' },
        el('h2', {}, label),
        el('p', {}, 'Enter a city, a postal code, or both.'),
        ...deliveryLocationFields.map(({ key, label, max }) =>
          el(
            'label',
            {},
            label,
            el('input', {
              name: key,
              maxlength: max,
              autocomplete: 'off',
              autofocus: key === 'city',
            }),
          ),
        ),
        el(
          'div',
          { class: 'delivery-location-actions' },
          el(
            'button',
            { type: 'button', 'data-location-clear': '', hidden: true },
            'Clear location',
          ),
          el('button', { type: 'button', 'data-location-cancel': '' }, 'Cancel'),
          el('button', { type: 'submit', class: 'delivery-location-save' }, 'Save location'),
        ),
      ),
    ),
  )
}
