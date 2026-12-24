export { storefrontHeader, productCard } from '../library/built-in-storefront-defaults.ts'
export { flattenLayoutNodes as flattenStorefrontLayers } from '@ui-builder/core/layout'

import type { BlockTemplateNode } from '@ui-builder/core/layout'
import type { LayoutNode } from '@ui-builder/core/layout'

export function hasStorefrontSearch(nodes: LayoutNode[], inHeader = false): boolean {
  return nodes.some(
    (node) =>
      (inHeader && node.type === 'storeSearch') ||
      (node.type === 'container' &&
        hasStorefrontSearch(node.children, inHeader || node.props.layout === 'storeHeader')),
  )
}

export function findMarketplaceCatalog(
  nodes: LayoutNode[],
): Extract<LayoutNode, { type: 'container' }> | undefined {
  for (const node of nodes) {
    if (node.type !== 'container') {
      continue
    }

    if (node.props.layout === 'catalog') {
      return node
    }

    const nested = findMarketplaceCatalog(node.children)

    if (nested) {
      return nested
    }
  }
}

export function catalogCategories(catalog: Extract<LayoutNode, { type: 'container' }>) {
  const categories = catalog.children.flatMap((node) =>
    node.type === 'container' && isProductCard(node)
      ? [readProductCard(node.children, node.name).category]
      : [],
  )

  return [...new Set(categories.filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export {
  catalogControls,
  productCardLayer,
  shoppingBagButtonProps,
  storefrontHeaderLayer,
} from './marketplace-template-builders.ts'

export function initialCatalogProductLimit(editorial: boolean | undefined, nodes: LayoutNode[]) {
  return editorial && containsCatalogResults(nodes) ? 4 : 0
}

export function containsCatalogResults(nodes: LayoutNode[]): boolean {
  return nodes.some(
    (node) =>
      node.type === 'catalogResults' ||
      (node.type === 'container' &&
        node.props.layout !== 'product' &&
        node.props.layout !== 'catalog' &&
        containsCatalogResults(node.children)),
  )
}

export function isProductCard(node: LayoutNode) {
  return node.type === 'container' && node.props.layout === 'product'
}

export function productCardParts(children: LayoutNode[]) {
  const parts: LayoutNode[] = []
  const listing: LayoutNode[] = []

  function visit(child: LayoutNode, inListing: boolean) {
    if (isProductCard(child)) {
      return
    }

    parts.push(child)

    const details = child.type === 'container' && child.props.layout === 'productDetails'

    if (inListing && !details) {
      listing.push(child)
    }

    if (child.type === 'container') {
      child.children.forEach((descendant) => visit(descendant, inListing && !details))
    }
  }

  children.forEach((child) => visit(child, true))

  return { parts, listing }
}

export function readProductCard(children: LayoutNode[], fallbackTitle = 'Product') {
  const { parts, listing } = productCardParts(children)

  const find = (type: LayoutNode['type']) => listing.find((part) => part.type === type)?.props

  const purchase = parts.find((part) => part.type === 'productBuy')

  return {
    title: find('heading')?.text ?? fallbackTitle,
    details: parts.find(
      (part) => part.type === 'container' && part.props.layout === 'productDetails',
    ),
    purchase,
    maker:
      listing.find((part) => part.type === 'text' && part.props.productField === 'maker')?.props
        .text ?? '',
    price: find('productPrice')?.text ?? '',
    image: find('image'),
    gallery: parts
      .filter((part) => part.type === 'image' && part.props.productGalleryImage)
      .map((part) => part.props),
    reviews: parts.filter((part) => part.type === 'productReview'),
    category: find('productCategory')?.text.trim() ?? '',
    sku: purchase?.props.sku ?? '',
    searchText: parts
      .flatMap((part) =>
        ['heading', 'text', 'productCategory', 'badge'].includes(part.type)
          ? [part.props.text]
          : [],
      )
      .join(' ')
      .toLowerCase(),
  }
}

export function shoppingContentLayer(node: LayoutNode): BlockTemplateNode | undefined {
  const { text, description, align, cardStyle, size, initiallyOpen } = node.props
  const name = node.name ?? text

  if (node.type === 'card') {
    let padding = 20

    if (size === 'small') {
      padding = 12
    } else if (size === 'large') {
      padding = 28
    }

    return {
      name,
      type: 'container',
      props: {
        text: '',
        containerSurface: 'panel',
        background: cardStyle === 'filled' ? '#f7f9f7' : '#ffffff',
        padding,
        gap: 8,
      },
      children: [
        { name: 'Card title', type: 'heading', props: { text, align, size: 'small' } },
        {
          name: 'Card description',
          type: 'text',
          props: { text: description ?? '', align, textStyle: 'muted' },
        },
      ],
    }
  }

  if (node.type === 'accordion') {
    return {
      name,
      type: 'container',
      props: {
        text,
        layout: 'disclosure',
        padding: 12,
        gap: 8,
        initiallyOpen,
        background: '#ffffff',
      },
      children: [
        {
          name: 'Answer',
          type: 'text',
          props: { text: description ?? '', size: 'small', textStyle: 'muted' },
        },
      ],
    }
  }
}

export function productDescriptionLayers(nodes: LayoutNode[]): LayoutNode[] {
  return nodes.flatMap((node) => {
    if (
      node.type === 'productBuy' ||
      node.type === 'productReview' ||
      (node.type === 'image' && node.props.productGalleryImage)
    ) {
      return []
    }

    return [
      node.type === 'container'
        ? { ...node, children: productDescriptionLayers(node.children) }
        : node,
    ]
  })
}

export function summarizeProductReviews(reviews: LayoutNode[]) {
  const scores = [5, 4, 3, 2, 1].map((value) => ({
    value,
    count: reviews.filter(({ props }) => Number(props.reviewRating) === value).length,
  }))

  const average = reviews.length
    ? (scores.reduce((sum, score) => sum + score.count * score.value, 0) / reviews.length).toFixed(
        1,
      )
    : '0.0'

  return { scores, average }
}
