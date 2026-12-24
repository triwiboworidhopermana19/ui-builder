import type { ExportPage } from '@ui-builder/codegen'
import {
  describePrototypeDelivery,
  prototypeShipping,
} from '@ui-builder/commerce/prototype-checkout'
import {
  productDescriptionLayers,
  summarizeProductReviews,
} from '@ui-builder/commerce/marketplaceLayers'
import { element } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'

import type { ProductDetails } from './product-pages.ts'

export function renderProductShowcase(
  renderer: ExportRenderer,
  page: ExportPage,
  details: ProductDetails,
) {
  const { card, photos } = details

  const gallery = photos.flatMap((photo) => {
    const src = renderer.asset(page, photo.source)

    return src ? [{ src, alt: photo.alt || card.title }] : []
  })

  const descriptionLayers = card.details ? productDescriptionLayers([card.details]) : []

  const description = descriptionLayers.map((layer) =>
    renderer.renderInlineLayer(page, layer, { product: card }),
  )

  const delivery = describePrototypeDelivery(prototypeShipping)
  const rating = productRatingLabel(card.reviews)

  const markup = element(
    'div',
    { class: 'product-showcase' },
    renderProductGallery(gallery),
    element(
      'div',
      { class: 'export-product-info' },
      renderProductSummary(card, rating),
      ...description,
      renderMaker(card.maker),
      element(
        'section',
        { class: 'product-delivery-section' },
        element('h2', {}, 'Delivery'),
        element('p', {}, delivery),
      ),
    ),
  )

  return { markup, photos: gallery, description, delivery, rating }
}

function renderProductGallery(photos: { src: string; alt: string }[]) {
  const mainPhoto = photos[0]

  if (!mainPhoto) {
    return
  }

  const thumbnails = photos.map(({ src, alt }, index) =>
    element(
      'button',
      {
        type: 'button',
        'data-gallery-source': src,
        'data-gallery-alt': alt,
        'aria-label': `Show product image ${index + 1}`,
        'aria-pressed': String(index === 0),
      },
      element('img', { src, alt: '', loading: 'lazy' }),
    ),
  )

  return element(
    'div',
    { class: 'export-product-gallery-pane' },
    element('img', { ...mainPhoto, class: 'export-product-photo', 'data-product-photo': '' }),
    element(
      'div',
      { class: 'product-thumbnails', role: 'group', 'aria-label': 'Product images' },
      ...thumbnails,
    ),
  )
}

function productRatingLabel(reviews: ProductDetails['card']['reviews']) {
  const reviewCount = reviews.length

  if (!reviewCount) {
    return ''
  }

  const reviewLabel = reviewCount === 1 ? 'review' : 'reviews'
  const rating = summarizeProductReviews(reviews).average

  return `${rating} · ${reviewCount} ${reviewLabel}`
}

function renderProductSummary(
  { category, title, price, sku }: ProductDetails['card'],
  rating: string,
) {
  return element(
    'header',
    { class: 'product-intro' },
    category && element('p', { class: 'product-category-label' }, category),
    element('h1', { class: 'product-detail-title' }, title),
    rating &&
      element(
        'a',
        {
          href: '#product-reviews-heading',
          class: 'product-text-link product-rating-link',
          'data-review-jump': '',
        },
        element('span', { class: 'review-stars', 'aria-hidden': 'true' }, '★'),
        ` ${rating}`,
      ),
    price && element('p', { class: 'product-detail-price', 'data-sku-price': sku }, price),
  )
}

function renderMaker(maker: string) {
  if (!maker) {
    return
  }

  return element(
    'section',
    { class: 'product-meta-section' },
    element(
      'span',
      { class: 'product-maker-initial', 'aria-hidden': 'true' },
      maker.trim().charAt(0).toUpperCase(),
    ),
    element('div', {}, element('h2', {}, 'Made by'), element('p', {}, maker)),
  )
}
