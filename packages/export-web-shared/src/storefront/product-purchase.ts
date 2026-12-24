import type { ExportPage } from '@ui-builder/codegen'
import { formatCheckoutMoney } from '@ui-builder/commerce/checkoutInventory'
import { prototypeStock } from '@ui-builder/commerce/prototype-checkout'
import { payOnDeliveryLabel } from '@ui-builder/commerce/orderPayment'
import { element } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'
import { cartProduct, productCheckoutUrl } from './shopping-bag.ts'

import type { ProductDetails } from './product-pages.ts'

type Product = ProductDetails['card']

export function renderPurchaseOptions(renderer: ExportRenderer, page: ExportPage, card: Product) {
  if (!card.purchase) {
    return
  }

  const item = cartProduct(renderer, page, card)
  const price = item?.['data-product-unit-price']
  const limit = item?.['data-product-quantity-limit'] ?? 0
  const checkoutUrl = productCheckoutUrl(renderer, page)
  const addToBag = renderer.renderInlineLayer(page, card.purchase, { product: card })
  addToBag.attrs.class = [addToBag.attrs.class, 'product-primary-action'].filter(Boolean).join(' ')

  if (!card.purchase.props.text) {
    addToBag.children = ['Add to bag']
  }

  const stock = limit ? `${prototypeStock} in stock` : 'Unavailable'
  const subtotal = price === undefined ? '—' : formatCheckoutMoney(price)

  const markup = element(
    'aside',
    { class: 'product-order-rail export-product-order', 'aria-label': 'Purchase options' },
    element(
      'section',
      {
        class: 'product-purchase-panel',
        ...item,
      },
      element('h2', {}, 'Order this item'),
      element(
        'div',
        { class: 'product-purchase-row' },
        element(
          'div',
          { class: 'product-stepper', role: 'group', 'aria-label': 'Quantity' },
          element(
            'button',
            {
              type: 'button',
              'aria-label': 'Decrease quantity',
              'data-product-decrease': '',
              disabled: true,
            },
            '−',
          ),
          element('output', { 'aria-label': 'Selected quantity' }, '1'),
          element(
            'button',
            {
              type: 'button',
              'aria-label': 'Increase quantity',
              'data-product-increase': '',
              disabled: true,
            },
            '+',
          ),
        ),
        element('span', {}, stock),
      ),
      element(
        'div',
        { class: 'product-purchase-row product-purchase-subtotal' },
        element('span', {}, 'Subtotal'),
        element('strong', {}, subtotal),
      ),
      addToBag,
      element(
        'button',
        {
          type: 'button',
          class: 'product-secondary-action',
          'data-cart-buy': '',
          'data-cart-destination': checkoutUrl,
          disabled: true,
        },
        'Buy now',
      ),
      element(
        'p',
        { class: 'product-payment-note', 'data-cart-status': '', 'aria-live': 'polite' },
        payOnDeliveryLabel,
      ),
    ),
  )

  return {
    markup,
    price,
    limit,
    stock,
    subtotal,
    action: addToBag,
    payment: payOnDeliveryLabel,
    checkoutUrl,
  }
}
