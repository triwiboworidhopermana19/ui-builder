import {
  resolveCatalogNodes,
  type CatalogPhoto,
  type CatalogProduct,
  type ProductCardNode,
} from '@ui-builder/commerce/catalogProducts'
import { readProductCard } from '@ui-builder/commerce/marketplaceLayers'
import { availableProductSlug } from '@ui-builder/commerce/catalogIdentity'
import type { ExportPage, ExportProjectPreparation } from '@ui-builder/codegen'

type ProductCard = ReturnType<typeof readProductCard>

export interface ProductDetails {
  key: string
  slug: string
  listing: ExportPage
  card: ProductCard
  photos: CatalogPhoto[]
}

export type ProductPage = ExportPage & { extension: { id: 'storefront'; data: ProductDetails } }

export function isProductPage(page: ExportPage): page is ProductPage {
  return page.extension?.id === 'storefront'
}

export function productDetails(page: ExportPage): ProductDetails | undefined {
  if (isProductPage(page)) {
    return page.extension.data
  }
}

export function exportProductKey(page: ExportPage, node: ProductCardNode) {
  return node.props.catalogProductId
    ? `catalog:${node.props.catalogProductId}`
    : `listing:${page.id}:${node.id}`
}

function buildProductPage(
  key: string,
  listing: ExportPage,
  card: ProductCard,
  catalogProduct: CatalogProduct | undefined,
  usedSlugs: Set<string>,
) {
  const slug = catalogProduct?.slug || availableProductSlug(card.title, usedSlugs)
  usedSlugs.add(slug)

  const { image, gallery } = card
  const coverPhoto = image?.imageSource ? [{ source: image.imageSource, alt: image.text }] : []

  const cardGallery = gallery.flatMap(({ imageSource, text }) =>
    imageSource ? [{ source: imageSource, alt: text }] : [],
  )

  const photos = [...coverPhoto, ...(catalogProduct?.gallery ?? []), ...cardGallery]

  const photosBySource = new Map(
    photos.filter(({ source }) => source).map((photo) => [photo.source, photo]),
  )

  const storefrontShell = listing.nodes.filter(
    (layer) =>
      layer.type === 'container' &&
      (layer.props.layout === 'storeHeader' || layer.props.landmark === 'footer'),
  )

  const page: ProductPage = {
    id: `product:${slug}`,
    title: card.title,
    slug: `product/${slug}`,
    file: `product-${slug}.html`,
    nodes: storefrontShell,
    sharedIds: listing.sharedIds,
    extension: {
      id: 'storefront',
      data: { key, slug, listing, card, photos: [...photosBySource.values()] },
    },
  }

  return { page, images: photos.map(({ source }) => source) }
}

export function prepareStorefrontPages(
  products: readonly CatalogProduct[],
): Pick<ExportProjectPreparation, 'resolveNodes' | 'derivePage'> {
  const catalog = new Map(products.map((product) => [product.id, product]))
  const usedSlugs = new Set(products.map(({ slug }) => slug))
  const discovered = new Set<string>()

  return {
    resolveNodes: (nodes) => resolveCatalogNodes(nodes, catalog),
    derivePage(listing, layer) {
      if (layer.type !== 'container' || layer.props.layout !== 'product') {
        return
      }

      const card = readProductCard(layer.children, layer.name)

      if (!card.details && !card.image?.opensProductDetails) {
        return
      }

      const key = exportProductKey(listing, layer)

      if (discovered.has(key)) {
        return
      }

      const linkedProduct = catalog.get(layer.props.catalogProductId ?? '')
      const detail = buildProductPage(key, listing, card, linkedProduct, usedSlugs)
      discovered.add(key)

      return detail
    },
  }
}
