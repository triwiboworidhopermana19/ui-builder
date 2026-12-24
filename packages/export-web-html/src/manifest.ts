import {
  exportAdapterApiVersion,
  type ExportAdapterManifest,
  type ExportPage,
} from '@ui-builder/codegen'

import { productDetails } from '@ui-builder/export-web-shared/storefront'

export const htmlProductFile = 'product.html'

export function htmlPageEntry(page: ExportPage) {
  const product = productDetails(page)

  return product
    ? htmlProductFile + '?' + new URLSearchParams({ slug: product.slug }).toString()
    : page.file
}

export const htmlExportManifest = {
  apiVersion: exportAdapterApiVersion,
  id: 'html',
  label: 'HTML website',
  detail:
    'Open index.html after unzipping. Includes pages, styles, interactions, and local assets.',
} as const satisfies ExportAdapterManifest
