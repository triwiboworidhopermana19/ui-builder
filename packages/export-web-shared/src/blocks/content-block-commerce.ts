import type { ExportPage } from '@ui-builder/codegen'
import { isProductPage } from '../storefront/product-pages.ts'
import type { LayoutNode } from '@ui-builder/core/layout'
import { hasCheckout } from '@ui-builder/commerce/checkoutLayers'
import { element as el, type ElementNode } from '../markup.ts'
import { renderCheckout } from '../storefront/checkout-controls.ts'
import { renderDeliveryLocation } from '../storefront/delivery-location.ts'
import { renderProductReview } from '../storefront/product-reviews.ts'
import type { ExportRenderer, RenderContext } from '../render.ts'
import { cartProduct, renderCartItems, renderCartTotals } from '../storefront/shopping-bag.ts'

export function renderCommerceBlock(
  renderer: ExportRenderer,
  page: ExportPage,
  node: LayoutNode,
  context: RenderContext,
): ElementNode | undefined {
  const { props } = node
  const { text, description } = props

  switch (node.type) {
    case 'deliveryLocation':
      return renderDeliveryLocation(renderer, node.id, text)

    case 'productCategory':
      return el('p', { class: 'product-category muted' }, text)

    case 'productPrice':
      return el('p', { class: 'product-price', 'data-sku-price': context.product?.sku }, text)

    case 'productReview':
      return renderProductReview(renderer, page, node, context.includeReviewActions)

    case 'productBuy':
      return el(
        'button',
        {
          type: 'button',
          class: 'action',
          disabled: true,
          'data-cart-add': '',
          ...(!isProductPage(page) &&
            context.product &&
            cartProduct(renderer, page, context.product)),
        },
        text || 'Add to bag',
      )

    case 'cartItems':
      return renderCartItems(text)

    case 'orderTotals':
      return renderCartTotals(text, hasCheckout(page.nodes))

    case 'checkoutForm':
      renderer.hasSkeletons = true

      return renderCheckout(text, description)

    default:
      return undefined
  }
}
