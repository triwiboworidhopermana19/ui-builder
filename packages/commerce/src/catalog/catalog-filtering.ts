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

const searchTermSeparator = /\s+/

export function availableCatalogCategory(products: readonly CategorizedProduct[], category = '') {
  return products.some((product) => product.category === category) ? category : ''
}

export function filterCatalog<Product extends SearchableProduct>(
  products: readonly Product[],
  { query, category, limit, expanded, fullCatalog }: CatalogFilters,
) {
  const search = query.trim().toLowerCase()
  const terms = search ? search.split(searchTermSeparator) : []

  const matches = products.filter((product) => {
    if (category && product.category !== category) {
      return false
    }
    if (!search) {
      return true
    }

    const searchText = product.searchText.toLowerCase()
    return terms.every((term) => searchText.includes(term))
  })

  const canToggleLimit = limit > 0 && !fullCatalog && !category && !search && matches.length > limit

  return {
    visibleProducts: canToggleLimit && !expanded ? matches.slice(0, limit) : matches,
    count: matches.length,
    canToggleLimit,
    canClearFilters: matches.length === 0 && Boolean(query || category),
  }
}
