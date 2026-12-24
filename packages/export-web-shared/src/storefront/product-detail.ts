import type { ExportPage } from '@ui-builder/codegen'
import type { LayoutNode } from '@ui-builder/core/layout'
import { flattenStorefrontLayers } from '@ui-builder/commerce/marketplaceLayers'
import { element } from '../markup.ts'
import { renderPurchaseOptions } from './product-purchase.ts'
import { renderProductReviews } from './product-reviews.ts'
import { renderProductShowcase } from './product-showcase.ts'
import type { ExportRenderer } from '../render.ts'

import type { ProductDetails, ProductPage } from './product-pages.ts'

export function renderProductDetail(
  renderer: ExportRenderer,
  page: ExportPage,
  details: ProductDetails,
) {
  const { card, listing } = details

  const header = renderProductHeader(renderer, page, listing, card)
  const share = renderShareDialog()
  const showcase = renderProductShowcase(renderer, page, details)
  const purchase = renderPurchaseOptions(renderer, page, card)
  const reviews = renderProductReviews(renderer, page, card.reviews)
  const related = renderRelatedProducts(renderer, page, listing, card.category)
  const cover = renderer.asset(page, card.image?.imageSource)

  const markup = element(
    'article',
    {
      class: 'product-page',
      'data-product-page': '',
    },
    header.markup,
    share,
    element('div', { class: 'product-page-grid' }, showcase.markup, purchase?.markup, reviews),
    related?.markup,
  )

  return {
    markup,
    header,
    share,
    showcase,
    purchase,
    reviews: card.reviews.length ? reviews : undefined,
    related,
    thumbnail: cover ? { src: cover, alt: card.image?.text || card.title } : undefined,
  }
}

function renderProductHeader(
  renderer: ExportRenderer,
  page: ExportPage,
  listing: ExportPage,
  card: ProductDetails['card'],
) {
  const listingLayers = flattenStorefrontLayers(listing.nodes)

  const storeHeader = listingLayers.find(
    (layer) => layer.type === 'container' && layer.props.layout === 'storeHeader',
  )

  const headerName =
    storeHeader?.type === 'container'
      ? flattenStorefrontLayers(storeHeader.children).find((layer) => layer.type === 'heading')
          ?.props.text
      : undefined

  const storeName = headerName || 'Store'

  const opensShoppingBag = (layer: LayoutNode) =>
    layer.type === 'button' && layer.props.action?.kind === 'openBag'

  const shoppingBag =
    listingLayers.find(opensShoppingBag) ??
    renderer.document.pages
      .flatMap((entry) => flattenStorefrontLayers(entry.nodes))
      .find(opensShoppingBag)

  const listingUrl = renderer.link(page, listing)
  const categoryUrl = `${listingUrl}?${new URLSearchParams({ collection: card.category })}`
  const backIcon = renderer.navigationIcon('back')
  const shareIcon = renderer.icon('share-2')
  const chevron = renderer.navigationIcon('chevron')
  const bag = shoppingBag && renderer.renderInlineLayer(page, shoppingBag)

  const backToStore = element(
    'a',
    { href: listingUrl, class: 'product-toolbar-button', 'aria-label': 'Back to store' },
    backIcon,
    element('span', { class: 'product-action-full' }, 'Back to store'),
    element('span', { class: 'product-action-short' }, 'Back'),
  )

  const shareProduct = element(
    'button',
    {
      type: 'button',
      class: 'product-toolbar-button',
      'data-share-product': '',
      'aria-label': 'Share product',
    },
    shareIcon,
    element('span', { class: 'product-action-full' }, 'Share product'),
    element('span', { class: 'product-action-short' }, 'Share'),
  )

  const toolbar = element(
    'div',
    { class: 'product-page-actions' },
    backToStore,
    shareProduct,
    bag && element('div', { class: 'product-page-bag' }, bag),
  )

  const breadcrumbs = element(
    'nav',
    { 'aria-label': 'Breadcrumb', class: 'product-breadcrumb' },
    element(
      'ol',
      {},
      element('li', {}, element('a', { href: listingUrl, class: 'product-text-link' }, storeName)),
      card.category &&
        element(
          'li',
          {},
          chevron,
          element('a', { href: categoryUrl, class: 'product-text-link' }, card.category),
        ),
      element('li', { 'aria-current': 'page' }, chevron, element('span', {}, card.title)),
    ),
  )

  return {
    markup: element('header', { class: 'product-page-top' }, toolbar, breadcrumbs),
    storeName,
    listingUrl,
    categoryUrl,
    backIcon,
    shareIcon,
    chevron,
    bag,
  }
}

function renderShareDialog() {
  return element(
    'dialog',
    { class: 'product-share-dialog', 'aria-labelledby': 'product-share-title' },
    element(
      'div',
      { class: 'product-share-heading' },
      element('h2', { id: 'product-share-title' }, 'Share product'),
      element(
        'button',
        {
          type: 'button',
          class: 'product-toolbar-button',
          'data-close-dialog': '',
          autofocus: true,
        },
        'Close',
      ),
    ),
    element('p', { class: 'muted small' }, 'Anyone with the link can view this product.'),
    element(
      'label',
      { class: 'small' },
      'Product link',
      element('input', { type: 'url', readonly: true }),
    ),
    element(
      'button',
      { type: 'button', class: 'product-toolbar-button', 'data-copy-product': '' },
      'Copy link',
    ),
    element('p', { class: 'small', role: 'status', 'data-share-status': '', hidden: true }),
  )
}

function renderRelatedProducts(
  renderer: ExportRenderer,
  page: ExportPage,
  listing: ExportPage,
  category: string,
) {
  const matches: ProductPage[] = []
  const alternatives: ProductPage[] = []

  for (const entry of renderer.productPages.values()) {
    if (entry.id === page.id || !entry.extension.data.card.details) {
      continue
    }
    if (entry.extension.data.card.category === category) {
      matches.push(entry)
    } else if (alternatives.length < 4) {
      alternatives.push(entry)
    }
    if (matches.length === 4) {
      break
    }
  }

  const related = [...matches, ...alternatives].slice(0, 4)

  if (!related.length) {
    return
  }

  const tiles = related.map((productPage) => {
    const { card } = productPage.extension.data
    const src = renderer.asset(page, card.image?.imageSource)

    return element(
      'a',
      { class: 'product-related-card', href: renderer.link(page, productPage) },
      src &&
        element(
          'figure',
          {},
          element('img', { src, alt: card.image?.text || card.title, loading: 'lazy' }),
        ),
      element('strong', {}, card.title),
      element('span', { class: 'muted small', 'data-sku-price': card.sku }, card.price),
    )
  })

  const collectionUrl = `${renderer.link(page, listing)}?collection=`

  const markup = element(
    'section',
    { class: 'product-related', 'aria-labelledby': 'related-products-heading' },
    element(
      'div',
      { class: 'export-related-heading' },
      element('h2', { id: 'related-products-heading' }, 'More from the store'),
      element('a', { href: collectionUrl, class: 'product-text-link' }, 'View collection'),
    ),
    element('div', { class: 'product-related-grid' }, ...tiles),
  )

  return { markup, collectionUrl, slugs: related.map((entry) => entry.extension.data.slug) }
}
