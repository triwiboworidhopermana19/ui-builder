import { computed, inject, provide, reactive, ref, watch, watchEffect } from 'vue'
import { availableCatalogCategory, filterCatalog } from '@ui-builder/commerce/catalogFiltering'
import { isOrderSummaryPanel } from '@ui-builder/commerce/checkoutLayers'
import { dashboardPeriods } from '@ui-builder/dashboard/dashboardOptions'
import type { ContainerProps } from '@ui-builder/project-preset/containerStyle'
import { findLayoutNode, type LayoutNode } from '@ui-builder/core/layout'
import {
  initialCatalogProductLimit,
  isProductCard,
  readProductCard,
} from '@ui-builder/commerce/marketplaceLayers'
import {
  catalogKey,
  productCardKey,
  productPageKey,
  storefrontKey,
} from '@ui-builder/commerce-ui/storefront'
import type { TableDateFilter } from '@ui-builder/dashboard/analyticsData'
import { tableDateFiltersKey, tableSearchKey } from '@ui-builder/dashboard-ui/table-scope'
import { pageRuntimeKey, type SearchTarget } from '@ui-builder/vue-runtime/page-runtime'
import { useDashboard } from '@ui-builder/dashboard-ui/dashboard-scope'

type CanvasCatalogProps = {
  nodes: LayoutNode[]
  preview?: boolean
  parentId?: string
  containerStyle?: ContainerProps
  selectedId?: string
}

export function useCanvasCatalog(props: CanvasCatalogProps) {
  const catalog = computed(() => props.containerStyle?.layout === 'catalog')
  const storefront = inject(storefrontKey)

  const storefrontCatalog = computed(() =>
    Boolean(storefront?.catalogId.value === props.parentId && catalog.value),
  )

  const runtime = inject(pageRuntimeKey)
  const dashboard = useDashboard()

  const arrivalFilter = computed(() => {
    const filter = runtime?.arrivalFilter.value

    return props.preview && filter?.target === props.parentId ? filter : undefined
  })

  const fullCatalog = computed(
    () =>
      Boolean(storefrontCatalog.value && storefront?.showFullCatalog.value) ||
      (arrivalFilter.value?.key === 'category' && arrivalFilter.value.value === ''),
  )

  const editorial = computed(() => catalog.value && Boolean(props.containerStyle?.catalogEditorial))
  const dense = computed(() => catalog.value && props.containerStyle?.catalogDense)
  const localQuery = ref('')
  const localCategory = ref('')
  const showAllProducts = ref(false)

  const productQuery = computed({
    get: () =>
      storefrontCatalog.value && props.preview ? (storefront?.query.value ?? '') : localQuery.value,
    set: (value: string) => {
      if (storefrontCatalog.value && props.preview && storefront) {
        storefront.query.value = value
      } else {
        localQuery.value = value
      }
    },
  })

  const productCategory = computed({
    get: () =>
      storefrontCatalog.value && props.preview
        ? (storefront?.category.value ?? '')
        : localCategory.value,
    set: (value: string) => {
      if (storefrontCatalog.value && props.preview && storefront) {
        storefront.category.value = value
      } else {
        localCategory.value = value
      }
    },
  })

  const products = computed(() =>
    catalog.value
      ? props.nodes.flatMap((node) =>
          node.type === 'container' && isProductCard(node)
            ? [{ id: node.id, ...readProductCard(node.children, node.name) }]
            : [],
        )
      : [],
  )

  const productLimit = computed(() =>
    props.preview ? initialCatalogProductLimit(editorial.value, props.nodes) : 0,
  )

  const catalogResults = computed(() =>
    filterCatalog(products.value, {
      query: productQuery.value,
      category: productCategory.value,
      limit: productLimit.value,
      expanded: showAllProducts.value,
      fullCatalog: fullCatalog.value,
    }),
  )

  const visibleCatalogNodes = computed(() => {
    if (!catalog.value || !props.preview) {
      return props.nodes
    }

    const visibleIds = new Set(catalogResults.value.visibleProducts.map(({ id }) => id))

    return props.nodes.filter((node) => {
      if (isProductCard(node)) {
        return visibleIds.has(node.id)
      }

      return node.type !== 'storeSearch' || !storefrontCatalog.value || !storefront?.hasSearch.value
    })
  })

  const productCard = computed(() => props.containerStyle?.layout === 'product')
  const productPage = inject(productPageKey, false)
  const inheritedProduct = inject(productCardKey, null)

  const productScope = computed(() => ({
    id: props.parentId ?? '',
    catalogProductId: props.containerStyle?.catalogProductId,
    ...readProductCard(props.nodes),
  }))

  if (productCard.value) {
    provide(productCardKey, productScope)
  }

  function showListingNode(node: LayoutNode) {
    if (props.preview && storefront && isOrderSummaryPanel(node)) {
      return Boolean(storefront.cart.value.length || storefront.checkoutItem.value)
    }

    const product = productCard.value ? productScope.value : inheritedProduct?.value

    if (!product) {
      return true
    }
    if (props.preview && node.type === 'badge' && !node.props.text) {
      return false
    }
    if (productPage || node.type !== 'container' || node.props.layout !== 'productDetails') {
      return true
    }

    if (props.preview) {
      return !product.image?.opensProductDetails
    }

    const selected = props.selectedId

    return Boolean(selected && (node.id === selected || findLayoutNode(node.children, selected)))
  }

  const tableQuery = ref('')

  if (props.containerStyle?.layout === 'tablePanel') {
    provide(tableSearchKey, tableQuery)
    provide(tableDateFiltersKey, reactive(new Map<symbol, TableDateFilter>()))
  }

  function clearFilters() {
    productQuery.value = ''
    productCategory.value = ''
  }

  function applyArrival(key: string, value?: string) {
    if (catalog.value && key === 'category') {
      productCategory.value = availableCatalogCategory(products.value, value)
    } else if (key === 'search') {
      if (catalog.value) {
        productQuery.value = value ?? ''
      }
      if (props.containerStyle?.layout === 'tablePanel') {
        tableQuery.value = value ?? ''
      }
    } else if (
      key === 'period' &&
      props.containerStyle?.layout === 'dashboard' &&
      dashboard?.value
    ) {
      dashboard.value.period.value =
        dashboardPeriods.find((period) => period.value === value)?.value ??
        props.containerStyle.dashboardInitialPeriod ??
        'all'
    }
  }

  watch(
    arrivalFilter,
    (filter, previous) => {
      if (previous && previous.key !== filter?.key) {
        applyArrival(previous.key)
      }
      if (filter) {
        applyArrival(filter.key, filter.value)
      }
    },
    { immediate: true },
  )

  watchEffect((cleanup) => {
    const id = props.parentId

    if (!runtime || !id || !props.preview) {
      return
    }

    let target: SearchTarget | undefined

    if (catalog.value) {
      target = { query: productQuery, category: productCategory }
    } else if (props.containerStyle?.layout === 'tablePanel') {
      target = { query: tableQuery }
    }

    if (!target) {
      return
    }

    runtime.searchTargets.set(id, target)
    cleanup(() => {
      if (runtime.searchTargets.get(id) === target) {
        runtime.searchTargets.delete(id)
      }
    })
  })

  if (catalog.value) {
    provide(catalogKey, {
      query: productQuery,
      category: productCategory,
      showAll: showAllProducts,
      showLimit: computed(() => catalogResults.value.canToggleLimit),
      canClear: computed(() => catalogResults.value.canClearFilters),
      count: computed(() => catalogResults.value.count),
      shown: computed(() => catalogResults.value.visibleProducts.length),
      editorial,
      preview: computed(() => Boolean(props.preview)),
      clear: clearFilters,
    })
  }

  return {
    catalog,
    editorial,
    dense,
    storefrontCatalog,
    products,
    productCard,
    showListingNode,
    visibleCatalogNodes,
  }
}
