import * as v from 'valibot'
import {
  commonContainerStyleEntries,
  containerLayoutLabels as basicLayoutLabels,
  defaultContainerStyle as basicDefaultStyle,
  type ContainerStyle,
} from '@ui-builder/core/containerStyle'
import { objectInputSchema } from '@ui-builder/core/validation'
import { storefrontContainerEntries } from '@ui-builder/commerce/container'
import { dashboardSectionEntries, dashboardStyleSchema } from '@ui-builder/dashboard/container'

export * from '@ui-builder/core/containerStyle'
export { catalogColumnOptions } from '@ui-builder/commerce/container'

export const containerLayouts = [
  'column',
  'row',
  'split',
  'catalog',
  'carousel',
  'dashboard',
  'dashboardCards',
  'dashboardInsights',
  'chartPanel',
  'tablePanel',
  'sidebar',
  'toolbar',
  'inline',
  'storeHeader',
  'storeHeaderRow',
  'product',
  'productDetails',
  'disclosure',
] as const

export const containerLayoutLabels = {
  ...basicLayoutLabels,
  catalog: 'Product catalog',
  dashboard: 'Dashboard',
  dashboardCards: 'Dashboard cards',
  dashboardInsights: 'Dashboard insights',
  chartPanel: 'Chart panel',
  tablePanel: 'Table panel',
  storeHeader: 'Storefront header',
  storeHeaderRow: 'Storefront header row',
  product: 'Product card',
  productDetails: 'Product details',
}

export function isContainerLayout(value: unknown): value is (typeof containerLayouts)[number] {
  return containerLayouts.some((layout) => layout === value)
}

export const defaultContainerStyle = {
  ...basicDefaultStyle,
  catalogDense: false,
  catalogEditorial: false,
}

const containerStyleSchema = v.pipe(
  objectInputSchema,
  v.object({
    ...commonContainerStyleEntries,
    ...storefrontContainerEntries,
    ...dashboardSectionEntries,
    layout: v.optional(v.picklist(containerLayouts), defaultContainerStyle.layout),
  }),
)

export function readContainerStyle(props: Record<string, unknown>): ContainerStyle | undefined {
  const result = v.safeParse(containerStyleSchema, props, { abortEarly: true })
  if (!result.success) return

  const {
    inlineOverflow,
    mobileNavigation,
    initiallyOpen,
    productPresentation,
    catalogProductId,
    catalogColumns,
    ...commonProps
  } = result.output

  switch (commonProps.layout) {
    case 'dashboard': {
      const dashboard = v.safeParse(dashboardStyleSchema, props, { abortEarly: true })
      if (dashboard.success) return { ...dashboard.output, ...commonProps }
      return
    }
    case 'inline':
      return commonProps.landmark === 'nav'
        ? { inlineOverflow, mobileNavigation, ...commonProps }
        : { inlineOverflow, ...commonProps }
    case 'disclosure':
      return { initiallyOpen, ...commonProps }
    case 'product':
      return { productPresentation, catalogProductId, ...commonProps }
    case 'catalog':
      return catalogColumns ? { catalogColumns, ...commonProps } : commonProps
    default:
      return commonProps
  }
}
