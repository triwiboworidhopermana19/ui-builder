interface CategorizedProduct {
  category: string
}

interface SearchableProduct extends CategorizedProduct {
  searchText: string
}

interface CatalogFilters {
  query: string
  category: string
  limit: number
  expanded: boolean
  fullCatalog: boolean
}

export function availableCatalogCategory(products: readonly CategorizedProduct[], category?: string): string
export function filterCatalog<Product extends SearchableProduct>(products: readonly Product[], filters: CatalogFilters): {
  visibleProducts: Product[]
  count: number
  canToggleLimit: boolean
  canClearFilters: boolean
}
