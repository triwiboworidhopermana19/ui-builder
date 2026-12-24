import { deliveryFields } from '@ui-builder/commerce/deliveryFields'
import { payOnDeliveryLabel } from '@ui-builder/commerce/orderPayment'
import { element as el } from '../markup.ts'

function renderDeliveryFields() {
  return el(
    'fieldset',
    { class: 'checkout-fields', 'data-checkout-fields': '', disabled: true },
    el('legend', { class: 'visually-hidden' }, 'Delivery details'),
    ...deliveryFields.map(({ key, label, max }) =>
      el(
        'label',
        {
          class: key === 'address' ? 'checkout-address' : undefined,
          'data-skeleton-part': 'field',
        },
        label,
        el('input', {
          name: key,
          type: key === 'email' ? 'email' : 'text',
          autocomplete: 'off',
          maxlength: max,
          required: true,
        }),
      ),
    ),
  )
}

export function renderCheckout(text: string, paymentText?: string) {
  return el(
    'section',
    {
      class: 'checkout',
      'data-demo-checkout': '',
      'data-checkout-loading': '',
      'data-skeleton': '',
    },
    el(
      'form',
      { 'data-checkout-form': '', 'aria-label': 'Delivery details', novalidate: true },
      el(
        'p',
        { class: 'checkout-hint', 'data-skeleton-part': 'text' },
        'Demo checkout. Use sample delivery details.',
      ),
      el(
        'p',
        { class: 'checkout-hint', 'data-checkout-empty': '', role: 'status', hidden: true },
        'Add an item to your bag to check out.',
      ),
      renderDeliveryFields(),
      el(
        'p',
        { class: 'checkout-payment', 'data-skeleton-part': 'payment' },
        el('span', {}, paymentText || 'Payment method'),
        el('strong', {}, payOnDeliveryLabel),
      ),
      el('p', { class: 'checkout-error', 'data-checkout-error': '', role: 'alert' }),
      el(
        'button',
        {
          class: 'action',
          type: 'submit',
          'data-checkout-submit': '',
          'data-skeleton-part': 'button',
          disabled: true,
        },
        text || 'Place order',
      ),
    ),
    el(
      'section',
      { 'data-order-receipt': '', hidden: true },
      el('h2', { 'data-checkout-confirmation': '', tabindex: '-1' }, 'Demo order placed'),
      el('p', {}, 'Order reference ', el('strong', { 'data-checkout-receipt-id': '' })),
      el('p', {}, 'Order total ', el('strong', { 'data-checkout-receipt-total': '' })),
    ),
  )
}
