import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import type { BuilderProject as BasicProject } from '@ui-builder/core/project'

export type { BuilderPage, SharedSection } from '@ui-builder/core/project'

export interface BuilderProject extends BasicProject {
  theme?: 'pasar-sela'
  products: CatalogProduct[]
}

export interface ProjectNavigationDiagnostic {
  code:
    | 'page-target'
    | 'section-target'
    | 'filter-target'
    | 'search-target'
    | 'bag-target'
    | 'checkout-target'
  pageId: string
  pageName: string
  layerId: string
  layerName: string
  target: string
  message: string
}
