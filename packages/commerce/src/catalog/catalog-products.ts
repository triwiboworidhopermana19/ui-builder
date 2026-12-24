import { safeParse } from 'valibot'
import { catalogProductSchema, maxCatalogGalleryPhotos } from './catalog-schema.ts'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import type { LayoutNode } from '@ui-builder/core/layout'
import { isProductCard, productCardParts } from '../storefront/marketplace-layers.ts'

export interface CatalogPhoto {
  source: string
  alt: string
}

export interface CatalogProduct {
  id: string
  name: string
  slug: string
  sku: string
  maker: string
  category: string
  description: string
  price: string
  badge: string
  photo: CatalogPhoto
  gallery: CatalogPhoto[]
}

export type ProductCardNode = Extract<LayoutNode, { type: 'container' }>

export function newCatalogProduct(id: string): CatalogProduct {
  return {
    id,
    name: '',
    slug: '',
    sku: '',
    maker: '',
    category: '',
    description: '',
    price: '',
    badge: '',
    photo: { source: '', alt: '' },
    gallery: [],
  }
}

export function readCatalogProduct(value: unknown): CatalogProduct | undefined {
  const result = safeParse(catalogProductSchema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

function fieldsForCard(card: ProductCardNode) {
  const { parts, listing } = productCardParts(card.children)
  const details = parts.find(
    (node): node is ProductCardNode =>
      node.type === 'container' && node.props.layout === 'productDetails',
  )

  return {
    title: listing.find((node) => node.type === 'heading'),
    maker: listing.find((node) => node.type === 'text' && node.props.productField === 'maker'),
    category: listing.find((node) => node.type === 'productCategory'),
    price: listing.find((node) => node.type === 'productPrice'),
    badge: listing.find((node) => node.type === 'badge'),
    photo: listing.find((node) => node.type === 'image' && !node.props.productGalleryImage),
    description:
      details && productCardParts(details.children).parts.find((node) => node.type === 'text'),
    purchase: parts.find((node) => node.type === 'productBuy'),
    gallery: parts.filter((node) => node.type === 'image' && node.props.productGalleryImage),
  }
}

export function catalogProductFromCard(card: ProductCardNode, id: string): CatalogProduct {
  const fields = fieldsForCard(card)
  const photo = (node?: LayoutNode) => ({
    source: node?.props.imageSource ?? '',
    alt: node?.props.text ?? '',
  })

  return {
    id,
    name: fields.title?.props.text.trim() || card.name || 'Product',
    slug: '',
    sku: fields.purchase?.props.sku ?? '',
    maker: fields.maker?.props.text ?? '',
    category: fields.category?.props.text ?? '',
    description: fields.description?.props.text ?? '',
    price: fields.price?.props.text ?? '',
    badge: fields.badge?.props.text ?? '',
    photo: photo(fields.photo),
    gallery: fields.gallery
      .map(photo)
      .filter(({ source }) => source)
      .slice(0, maxCatalogGalleryPhotos),
  }
}

export function catalogFieldValues(card: ProductCardNode, product: CatalogProduct) {
  const fields = fieldsForCard(card)
  const bound = new Map<string, Partial<BlockProps>>()

  function assign(node: LayoutNode | undefined, value: Partial<BlockProps>) {
    if (node) {
      bound.set(node.id, value)
    }
  }

  assign(fields.title, { text: product.name })
  assign(fields.maker, { text: product.maker })
  assign(fields.category, { text: product.category })
  assign(fields.price, { text: product.price })
  assign(fields.badge, { text: product.badge })
  assign(fields.description, { text: product.description })
  assign(fields.purchase, { sku: product.sku })
  assign(fields.photo, { imageSource: product.photo.source, text: product.photo.alt })

  fields.gallery.forEach((node, index) =>
    assign(node, {
      imageSource: product.gallery[index]?.source ?? '',
      text: product.gallery[index]?.alt ?? '',
    }),
  )

  return bound
}

export function resolveCatalogNodes(
  nodes: LayoutNode[],
  products: ReadonlyMap<string, CatalogProduct>,
): LayoutNode[] {
  if (!products.size) {
    return nodes
  }

  function resolve(
    node: LayoutNode,
    inherited?: ReadonlyMap<string, Partial<BlockProps>>,
  ): LayoutNode {
    if (node.type !== 'container') {
      const values = inherited?.get(node.id)
      return values ? { ...node, props: { ...node.props, ...values } } : node
    }

    const product = node.props.catalogProductId
      ? products.get(node.props.catalogProductId)
      : undefined

    const bindings = product && isProductCard(node) ? catalogFieldValues(node, product) : inherited
    const children = node.children.map((child) => resolve(child, bindings))

    return children.some((child, index) => child !== node.children[index])
      ? { ...node, children }
      : node
  }

  return nodes.map((node) => resolve(node))
}

export function catalogProductCardFor(
  nodes: LayoutNode[],
  id: string,
  parent?: ProductCardNode,
): ProductCardNode | undefined {
  for (const node of nodes) {
    const product = node.type === 'container' && isProductCard(node) ? node : parent

    if (node.id === id) {
      return product
    }

    if (node.type !== 'container') {
      continue
    }

    const result = catalogProductCardFor(node.children, id, product)

    if (result) {
      return result
    }
  }
}
