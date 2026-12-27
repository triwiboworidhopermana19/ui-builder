import type { MarkupNode } from '../markup.ts'

export const runtimeFeatures = [
  'catalog',
  'navigation',
  'carousel',
  'countdown',
  'contact-form',
  'product-details',
  'shopping-bag',
  'reviews',
  'reporting',
] as const

export type RuntimeFeature = (typeof runtimeFeatures)[number]
export type RuntimeSources = Record<'core' | RuntimeFeature, string>

function featuresForAttribute(name: string, value: unknown): readonly RuntimeFeature[] {
  switch (name) {
    case 'data-search':
      return value === 'catalog' ? ['catalog'] : ['reporting']
    case 'data-catalog':
      return ['catalog']
    case 'data-back':
    case 'data-close-dialog':
    case 'data-drawer-toggle':
    case 'data-mobile-navigation':
    case 'data-navigation-disclosure':
    case 'data-section-link':
      return ['navigation']
    case 'data-carousel':
      return ['carousel']
    case 'data-countdown':
      return ['countdown']
    case 'data-contact-form':
      return ['contact-form']
    case 'data-product-page':
      return ['product-details']
    case 'data-bag-count':
    case 'data-cart-add':
    case 'data-cart-buy':
    case 'data-cart-checkout':
    case 'data-cart-items':
    case 'data-cart-total':
    case 'data-demo-checkout':
    case 'data-delivery-location':
      return ['shopping-bag']
    case 'data-product-reviews':
      return ['reviews']
    case 'data-chart':
    case 'data-dashboard':
    case 'data-sort-column':
    case 'data-record-sort':
    case 'data-table-date-filter':
    case 'data-table-status-filter':
    case 'data-clear-table-filters':
    case 'data-open-record-details':
      return ['reporting']
    default:
      return []
  }
}

export function browserFeatures(...pages: MarkupNode[]): RuntimeFeature[] {
  const needed = new Set<RuntimeFeature>()

  function visit(node: MarkupNode) {
    if (typeof node === 'string') {
      return
    }

    for (const [name, value] of Object.entries(node.attrs)) {
      for (const feature of featuresForAttribute(name, value)) {
        needed.add(feature)
      }
    }

    node.children.forEach(visit)
  }

  pages.forEach(visit)

  return runtimeFeatures.filter((feature) => needed.has(feature))
}

export function featureSource(sources: RuntimeSources, name: RuntimeFeature) {
  const source = sources[name]

  if (!source) {
    throw new Error(`Browser runtime source is unavailable for "${name}".`)
  }

  return source.trim()
}
