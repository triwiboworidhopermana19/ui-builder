import { computed, nextTick, ref, watch, type Ref } from 'vue'
import type { BuilderPage, BuilderProject } from '@ui-builder/project-preset'
import { provideStorefront } from '@ui-builder/commerce-ui/storefront'
import { usePagePreview } from './usePagePreview'

interface PreviewOptions {
  project: Readonly<Ref<BuilderProject>>
  layout: Readonly<Ref<BuilderPage>>
  renderLayout: Readonly<Ref<BuilderPage>>
  renderPages: Readonly<Ref<BuilderPage[]>>
  selectPage: (id: string) => void
  focusPage: (focusCatalog: boolean) => void
  focusPreviewButton: () => void
}

export function useBuilderPreview({
  project,
  layout,
  renderLayout,
  renderPages,
  selectPage,
  focusPage,
  focusPreviewButton,
}: PreviewOptions) {
  const isPreview = ref(false)
  const productRoute = ref<string>()

  const storefront = provideStorefront(
    renderLayout,
    isPreview,
    renderPages,
    computed(() => project.value.products),
    productRoute,
  )

  const navigation = usePagePreview(
    project,
    layout,
    isPreview,
    selectPage,
    (collection) => {
      storefront.openCollection(collection)
      focusPage(collection !== undefined)
    },
    productRoute,
    storefront.findProductPage,
  )
  watch(() => layout.value.id, storefront.resetPage)

  const activeProduct = computed(() => {
    const node = storefront.activeProduct.value

    return node?.type === 'container' ? node : undefined
  })

  const activeCatalogProduct = computed(() =>
    project.value.products.find(({ id }) => id === activeProduct.value?.props.catalogProductId),
  )

  const productUnavailable = computed(
    () => productRoute.value !== undefined && !activeProduct.value,
  )

  function exitPreview() {
    navigation.exit()
    void nextTick(focusPreviewButton)
  }

  function pausePreview() {
    const { query, category, showFullCatalog } = storefront
    const catalog = { query: query.value, category: category.value, full: showFullCatalog.value }
    const resume = navigation.pause()

    return {
      resume,
      restoreCatalog() {
        query.value = catalog.query
        category.value = catalog.category
        showFullCatalog.value = catalog.full
      },
    }
  }

  function closePreview() {
    if (
      productRoute.value !== undefined &&
      (!activeProduct.value || activeCatalogProduct.value?.slug === productRoute.value)
    ) {
      navigation.closeProduct()
    } else if (activeProduct.value) {
      void storefront.closeProduct()
    } else {
      exitPreview()
    }
  }

  function togglePreview() {
    if (isPreview.value) {
      exitPreview()
    } else {
      navigation.enter()
    }
  }

  return {
    isPreview,
    activeProduct,
    activeCatalogProduct,
    productUnavailable,
    checkoutEnabled: storefront.enabled,
    closeProduct: navigation.closeProduct,
    closePreview,
    pausePreview,
    togglePreview,
    resetStorefront: storefront.reset,
  }
}
