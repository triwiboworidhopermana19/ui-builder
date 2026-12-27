import { availableCatalogCategory, filterCatalog } from './support.ts'
import type { CatalogFeature, RuntimeContext } from './types.ts'

type CatalogFilters = Parameters<typeof filterCatalog>[1]

function catalogElements(catalog: HTMLElement, selector: string) {
  return [...catalog.querySelectorAll<HTMLElement>(selector)].filter(
    (element) => element.closest('[data-catalog]') === catalog,
  )
}

function catalogProducts(catalog: HTMLElement) {
  return catalogElements(catalog, '[data-product]').map((element) => ({
    element,
    category: element.dataset.category ?? '',
    searchText: element.dataset.searchText ?? element.textContent ?? '',
  }))
}

function closeCategoryNavigation(control: HTMLElement) {
  const disclosure = control.closest<HTMLDetailsElement>('details[data-navigation-disclosure]')

  if (disclosure?.open) {
    disclosure.open = false
    disclosure.querySelector('summary')?.focus()
  }
}

/* Catalog search, category filters, and product visibility. */
export default function mountCatalog({
  root,
  listen,
  onClick,
  list,
  collection,
  arrival,
  arrivalFor,
  inputs,
  onSearch,
  cancelSearch,
}: RuntimeContext): CatalogFeature {
  const catalogState = new Map<HTMLElement, CatalogFilters>()
  const catalogs = list(root, '[data-catalog]')
  const headerFilters = list(root, '[data-category-filter]').filter(
    (button) => !button.closest('[data-catalog]'),
  )

  function updateCatalog(catalog: HTMLElement) {
    const state = catalogState.get(catalog)

    if (!state) {
      return
    }

    const products = catalogProducts(catalog)
    const results = filterCatalog(products, state)
    const visible = new Set(results.visibleProducts)

    for (const product of products) {
      product.element.hidden = !visible.has(product)
    }

    const filters = catalogElements(catalog, '[data-category-filter]')
    if (catalog === catalogs[0]) filters.push(...headerFilters)
    filters.forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.categoryFilter === state.category)),
    )
    const { count, canToggleLimit, canClearFilters } = results
    const shown = visible.size
    const prefix = shown < count ? `Showing ${shown} of ` : ''
    const query = state.query.trim()
    const summary = `${prefix}${count} ${count === 1 ? 'product' : 'products'}${query ? ` for “${query}”` : ''}`
    catalogElements(catalog, '[data-catalog-count]').forEach((label) => {
      label.textContent = summary
    })
    catalogElements(catalog, '[data-show-all]').forEach((button) => {
      button.hidden = !canToggleLimit
      button.setAttribute('aria-expanded', String(state.expanded))
      button.textContent = state.expanded
        ? (button.dataset.showLess ?? '')
        : (button.dataset.showAll ?? '') + ' →'
    })
    catalogElements(catalog, '[data-catalog-clear]').forEach((button) => {
      button.hidden = !canClearFilters
    })
  }

  catalogs.forEach((catalog, index) => {
    catalogState.set(catalog, {
      query: '',
      category: index === 0 ? availableCatalogCategory(catalogProducts(catalog), collection) : '',
      expanded: false,
      fullCatalog: index === 0 && collection === '',
      limit: inputs.catalogLimit(catalog.dataset.limit),
    })
    updateCatalog(catalog)
  })

  function catalogForSearch(input: HTMLInputElement) {
    const target = input.dataset.target

    if (target) {
      return catalogs.find((catalog) => catalog.dataset.catalog === target)
    }

    return input.closest<HTMLElement>('[data-catalog]') ?? catalogs.at(0)
  }

  function setCatalogSearchValue(catalog: HTMLElement, value: string) {
    for (const input of list<HTMLInputElement>(root, '[data-search="catalog"]')) {
      if (catalogForSearch(input) === catalog) {
        input.value = value
      }
    }
  }

  function applyCatalogSearch(input: HTMLInputElement, submitted = false) {
    const catalog = catalogForSearch(input)

    if (!catalog) {
      return
    }

    const state = catalogState.get(catalog)

    if (!state) {
      return
    }
    if (submitted) {
      cancelSearch(input)
      state.category = ''
    }

    state.query = input.value
    updateCatalog(catalog)
    if (submitted && !input.closest('[data-catalog]') && !input.dataset.target) {
      catalog.focus()
    }
  }

  function applyArrivalFilter(catalog: HTMLElement) {
    if (
      !arrival ||
      (!arrivalFor(catalog.dataset.catalog, 'search') &&
        !arrivalFor(catalog.dataset.catalog, 'category'))
    ) {
      return
    }

    const state = catalogState.get(catalog)

    if (!state) {
      return
    }
    if (arrival.key === 'search') {
      state.query = arrival.value
      setCatalogSearchValue(catalog, state.query)
    } else {
      state.category = availableCatalogCategory(catalogProducts(catalog), arrival.value)
      state.fullCatalog = arrival.value === ''
    }

    updateCatalog(catalog)
  }

  catalogs.forEach(applyArrivalFilter)

  onClick('[data-search-submit]', (node) => {
    const input = node
      .closest('.store-search')
      ?.querySelector<HTMLInputElement>('[data-search="catalog"]')

    if (input) {
      applyCatalogSearch(input, true)
    }
  })
  onClick('[data-category-filter], [data-show-all], [data-catalog-clear]', (node) => {
    const { dataset } = node
    const catalog = node.closest<HTMLElement>('[data-catalog]') ?? catalogs.at(0)

    if (!catalog) {
      return
    }

    const state = catalogState.get(catalog)

    if (!state) {
      return
    }
    if ('catalogClear' in dataset) {
      state.category = ''
      state.query = ''
      setCatalogSearchValue(catalog, '')
    } else if ('categoryFilter' in dataset) {
      state.category = dataset.categoryFilter ?? ''
      if (headerFilters.includes(node)) closeCategoryNavigation(node)
    } else {
      state.expanded = !state.expanded
    }

    updateCatalog(catalog)
  })
  onSearch('catalog', applyCatalogSearch)
  listen(root, 'keydown', (event) => {
    if (
      event.key === 'Enter' &&
      !event.isComposing &&
      event.target instanceof HTMLInputElement &&
      event.target.matches('.store-search [data-search="catalog"]')
    ) {
      event.preventDefault()
      applyCatalogSearch(event.target, true)
    }
  })

  return {
    refresh() {
      catalogs.forEach(updateCatalog)
    },
    selectCategory(target, category) {
      const catalog = target.matches('[data-catalog]')
        ? target
        : (target.querySelector<HTMLElement>('[data-catalog]') ?? catalogs.at(0))

      if (!catalog) {
        return
      }

      const state = catalogState.get(catalog)

      if (!state) {
        return
      }

      state.query = ''
      state.category = category
      setCatalogSearchValue(catalog, '')
      updateCatalog(catalog)
    },
  }
}
