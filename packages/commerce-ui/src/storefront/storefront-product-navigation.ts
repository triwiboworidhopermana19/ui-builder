import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import { flattenLayoutNodes, type LayoutNode } from '@ui-builder/core/layout'
import { isProductCard } from '@ui-builder/commerce/marketplaceLayers'
import type { BuilderPage } from '@ui-builder/project-preset'

function linkedProductId(node: LayoutNode) {
  if (node.type === 'container' && isProductCard(node)) return node.props.catalogProductId
}

function findProductCard(nodes: LayoutNode[], productId: string) {
  return nodes.find((node) => linkedProductId(node) === productId)
}

export function createStorefrontProductIndex(products: CatalogProduct[], pages: BuilderPage[]) {
  const productsById = new Map(products.map((product) => [product.id, product]))
  const productsBySlug = new Map(products.map((product) => [product.slug, product]))
  const pagesByProduct = new Map<string, Set<BuilderPage>>()

  for (const page of pages) {
    for (const node of flattenLayoutNodes(page.nodes)) {
      const productId = linkedProductId(node)
      if (!productId) continue

      const linkedPages = pagesByProduct.get(productId)
      if (linkedPages) linkedPages.add(page)
      else pagesByProduct.set(productId, new Set([page]))
    }
  }

  function pageForSlug(slug: string, preferredPageId?: string) {
    const product = productsBySlug.get(slug)
    const linkedPages = product && pagesByProduct.get(product.id)
    if (!linkedPages) return

    for (const page of linkedPages) {
      if (page.id === preferredPageId) return page
    }
    return linkedPages.values().next().value
  }

  return {
    productById: (id: string) => productsById.get(id),
    productBySlug: (slug: string) => productsBySlug.get(slug),
    cardForProduct: findProductCard,
    pageForSlug,
  }
}
