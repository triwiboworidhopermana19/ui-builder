import type { ExportPage } from '@ui-builder/codegen'
import { productDetails } from './product-pages.ts'
import { hasCheckout } from '@ui-builder/commerce/checkoutLayers'
import { readCheckoutPrice } from '@ui-builder/commerce/checkoutInventory'
import { prototypeStock } from '@ui-builder/commerce/prototype-checkout'
import { isCheckoutSku, maxBagQuantity } from '@ui-builder/commerce/shoppingBag'
import {
  flattenStorefrontLayers,
  type readProductCard,
} from '@ui-builder/commerce/marketplaceLayers'
import { element as el } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'

type ProductCard = ReturnType<typeof readProductCard>

export function bagPage(pages: readonly ExportPage[], target?: string) {
  return (
    pages.find(({ id }) => id === target) ??
    pages.find(({ nodes }) =>
      flattenStorefrontLayers(nodes).some(({ type }) => type === 'cartItems'),
    )
  )
}

export function checkoutPage(pages: readonly ExportPage[], target?: string) {
  const checkout = pages.filter(({ nodes }) => hasCheckout(nodes))

  return checkout.find(({ id }) => id === target) ?? checkout[0]
}

export function productCheckoutUrl(renderer: ExportRenderer, page: ExportPage) {
  const { pages } = renderer.document
  const listing = flattenStorefrontLayers(productDetails(page)?.listing.nodes ?? page.nodes)

  const bagAction = listing.find(
    (node) => node.type === 'button' && node.props.action?.kind === 'openBag',
  )?.props.action

  const bag = bagPage(pages, bagAction?.kind === 'openBag' ? bagAction.target : undefined)
  const layers = flattenStorefrontLayers(bag?.nodes ?? [])

  const action = layers.find(
    (node) => node.type === 'button' && node.props.action?.kind === 'checkout',
  )?.props.action

  const checkout = checkoutPage(pages, action?.kind === 'checkout' ? action.target : undefined)

  if (checkout) {
    return renderer.link(page, checkout)
  }
}

export function cartProduct(renderer: ExportRenderer, page: ExportPage, card: ProductCard) {
  if (!isCheckoutSku(card.sku)) {
    return
  }

  const price = readCheckoutPrice(card.price)

  if (price === undefined) {
    return
  }

  const source = card.image?.imageSource || productDetails(page)?.photos[0]?.source

  return {
    'data-cart-sku': card.sku,
    'data-cart-name': card.title,
    'data-cart-thumbnail': renderer.asset(page, source),
    'data-product-unit-price': price,
    'data-product-quantity-limit': Math.min(prototypeStock, maxBagQuantity),
  }
}

export function renderCartItems(text: string) {
  return el(
    'div',
    { 'data-cart-items': '', tabindex: '-1' },
    el('p', { class: 'muted', 'data-cart-empty': '' }, text || 'Your bag is empty.'),
    el('ul', { 'data-cart-lines': '', 'aria-label': 'Items in your bag', hidden: true }),
  )
}

export function renderCartTotals(text: string, checkout: boolean) {
  const summaryPart = checkout ? { 'data-skeleton-part': 'text' } : {}

  return el(
    'section',
    {
      'data-cart-total': '',
      'data-cart-checkout-totals': checkout || undefined,
      'data-checkout-loading': checkout || undefined,
      'data-skeleton': checkout || undefined,
    },
    text ? el('h2', summaryPart, text) : undefined,
    checkout
      ? el('ul', { 'data-cart-summary-lines': '', 'aria-label': 'Order items', hidden: true })
      : undefined,
    el(
      'dl',
      {},
      el('dt', summaryPart, 'Subtotal'),
      el('dd', { ...summaryPart, 'data-cart-subtotal': '' }, '—'),
      el('dt', summaryPart, 'Delivery'),
      el('dd', { ...summaryPart, 'data-cart-shipping': '' }, '—'),
      el('dt', summaryPart, 'Total'),
      el('dd', { ...summaryPart, 'data-cart-grand-total': '' }, '—'),
    ),
  )
}
