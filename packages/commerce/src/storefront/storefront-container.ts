import * as v from 'valibot'
import { catalogProductIdSchema } from '../catalog/catalog-identity.ts'

export const catalogColumnOptions = [3, 4, 5, 6] as const

export interface StorefrontContainerStyle {
  catalogDense?: boolean
  catalogEditorial?: boolean
  catalogColumns?: (typeof catalogColumnOptions)[number]
  productPresentation?: 'card' | 'gallery'
  catalogProductId?: string
}

declare module '@ui-builder/core/containerStyle' {
  interface FeatureContainerLayouts {
    catalog: true
    storeHeader: true
    storeHeaderRow: true
    product: true
    productDetails: true
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Register the storefront container fields.
  interface FeatureContainerStyle extends StorefrontContainerStyle {}
}

export const storefrontContainerEntries = {
  catalogDense: v.optional(v.boolean(), false),
  catalogEditorial: v.optional(v.boolean(), false),
  productPresentation: v.optional(v.picklist(['card', 'gallery']), 'card'),
  catalogProductId: v.optional(catalogProductIdSchema),
  catalogColumns: v.optional(v.picklist(catalogColumnOptions)),
}
