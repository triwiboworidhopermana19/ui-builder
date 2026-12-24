import { computed, type ComputedRef } from 'vue'
import type { LayoutNode } from '@ui-builder/core/layout'
import { readProductCard } from '@ui-builder/commerce/marketplaceLayers'

export function useRelatedProducts(options: {
  productCards: ComputedRef<LayoutNode[]>
  currentKey: ComputedRef<string>
  category: ComputedRef<string>
  productSlug: (id?: string) => string | undefined
  productHref: (slug: string) => string | undefined
}) {
  return computed(() => {
    const shown = new Set([options.currentKey.value])
    return options.productCards.value
      .flatMap((node) => {
        if (node.type !== 'container') return []
        const slug = options.productSlug(node.props.catalogProductId)
        const entry = {
          id: node.id,
          slug,
          href: slug ? options.productHref(slug) : undefined,
          ...readProductCard(node.children, node.name),
        }
        const key = node.props.catalogProductId || entry.sku || node.id
        if (!entry.details || shown.has(key)) return []
        shown.add(key)
        return [entry]
      })
      .sort(
        (a, b) =>
          Number(b.category === options.category.value) -
          Number(a.category === options.category.value),
      )
      .slice(0, 4)
  })
}
