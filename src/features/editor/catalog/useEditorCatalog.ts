import { createEditorCatalogLookup } from './editor-catalog-lookup'
import { createEditorCatalogProductActions } from './editor-catalog-product-actions'
import type { EditorSession } from '../useEditorSession'

export function useEditorCatalog(session: EditorSession) {
  const lookup = createEditorCatalogLookup(session)
  const actions = createEditorCatalogProductActions(session, lookup)

  return {
    productUsage: lookup.productUsage,
    renderPages: lookup.renderPages,
    renderLayout: lookup.renderLayout,
    selectedProductCard: lookup.selectedProductCard,
    selectedProduct: lookup.selectedProduct,
    selectedProductFields: lookup.selectedProductFields,
    ...actions,
  }
}
