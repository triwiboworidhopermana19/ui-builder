import {
  resolveCatalogNodes,
  type CatalogProduct,
  type ProductCardNode,
} from '@ui-builder/commerce/catalogProducts'
import { readBlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { productCardParts } from '@ui-builder/commerce/marketplaceLayers'

export function attachCatalogProduct(card: ProductCardNode, product: CatalogProduct) {
  card.props.catalogProductId = product.id
  const { listing } = productCardParts(card.children)

  if (listing.some((node) => node.type === 'badge')) {
    return
  }

  const photoIndex = card.children.findIndex((node) => node.type === 'image')
  const props = readBlockProps('badge', { text: '' })!
  card.children.splice(photoIndex + 1, 0, {
    id: crypto.randomUUID(),
    name: 'Product badge',
    type: 'badge',
    props,
  })
}

export function unlinkCatalogProduct(
  card: ProductCardNode,
  productsById: ReadonlyMap<string, CatalogProduct>,
) {
  const id = card.props.catalogProductId

  if (!id) {
    return
  }

  const resolved = resolveCatalogNodes([card], productsById)[0]

  if (resolved?.type === 'container') {
    card.children = resolved.children
  }

  const product = productsById.get(id)
  const { parts } = productCardParts(card.children)

  const details = parts.find(
    (node) => node.type === 'container' && node.props.layout === 'productDetails',
  )

  const photoCount = parts.filter(
    (node) => node.type === 'image' && node.props.productGalleryImage,
  ).length
  if (details?.type === 'container' && product) {
    for (const photo of product.gallery.slice(photoCount)) {
      const props = readBlockProps('image', {
        text: photo.alt,
        imageSource: photo.source,
        productGalleryImage: true,
      })!
      details.children.push({
        id: crypto.randomUUID(),
        name: 'Gallery photo',
        type: 'image',
        props,
      })
    }
  }

  delete card.props.catalogProductId
}
