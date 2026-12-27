import {
  computed,
  nextTick,
  provide,
  ref,
  shallowRef,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from 'vue'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import {
  catalogCategories,
  findMarketplaceCatalog,
  flattenStorefrontLayers as flatten,
  hasStorefrontSearch,
  type readProductCard,
} from '@ui-builder/commerce/marketplaceLayers'
import type { BuilderPage } from '@ui-builder/project-preset'
import type { OrderItem } from './checkout/usePrototypeCommerce'
import { createStorefrontProductIndex } from './storefront-product-navigation'
import { useStorefrontCheckout } from './checkout/useStorefrontCheckout'

function createStorefront(
  layout: Readonly<Ref<BuilderPage>>,
  preview: Ref<boolean>,
  pages: Readonly<Ref<BuilderPage[]>>,
  catalogProducts: Readonly<Ref<CatalogProduct[]>>,
  routedProduct: Readonly<Ref<string | undefined>>,
) {
  const nodes = computed(() => flatten(layout.value.nodes))
  const projectNodes = computed(() => pages.value.flatMap((page) => flatten(page.nodes)))
  const productIndex = computed(() =>
    createStorefrontProductIndex(catalogProducts.value, pages.value),
  )
  const { setDirectCheckout, syncCheckoutPage, ...checkout } = useStorefrontCheckout({
    pageId: () => layout.value.id,
    preview,
    pages,
    pageLayers: nodes,
    projectLayers: projectNodes,
    catalogProducts,
  })
  const hasSearch = computed(() => hasStorefrontSearch(layout.value.nodes))
  const brand = computed(() => {
    const header = nodes.value.find(
      (node) => node.type === 'container' && node.props.layout === 'storeHeader',
    )
    return header?.type === 'container'
      ? flatten(header.children).find((child) => child.type === 'heading')?.props.text
      : undefined
  })
  const catalog = computed(() => findMarketplaceCatalog(layout.value.nodes))
  const catalogId = computed(() => catalog.value?.id)
  const productCards = computed(() =>
    nodes.value.filter((node) => node.type === 'container' && node.props.layout === 'product'),
  )
  const productNavigation = shallowRef<{ id: string; trigger: HTMLElement; scrollY: number }>()
  function productSlug(id?: string) {
    return id ? productIndex.value.productById(id)?.slug : undefined
  }
  function findProductPage(slug: string, preferredPageId?: string) {
    return productIndex.value.pageForSlug(slug, preferredPageId)
  }
  const activeProduct = computed(() => {
    const local = productCards.value.find((node) => node.id === productNavigation.value?.id)
    if (local) return local
    if (routedProduct.value !== undefined) {
      const product = productIndex.value.productBySlug(routedProduct.value)
      return product && productIndex.value.cardForProduct(nodes.value, product.id)
    }
  })
  watch(routedProduct, () => (productNavigation.value = undefined))
  watch(preview, (active) => {
    if (!active) productNavigation.value = undefined
  })

  function startDirectCheckout(pageId: string, item: OrderItem) {
    if (setDirectCheckout(pageId, item)) productNavigation.value = undefined
  }

  function openProduct(id: string, trigger: HTMLElement) {
    if (!preview.value || id === productNavigation.value?.id) return
    const previous = productNavigation.value
    productNavigation.value = {
      id,
      trigger: previous?.trigger ?? trigger,
      scrollY: previous?.scrollY ?? trigger.ownerDocument.defaultView?.scrollY ?? 0,
    }
  }

  async function closeProduct(collection?: string) {
    const navigation = productNavigation.value
    productNavigation.value = undefined
    if (!navigation) return
    if (collection !== undefined) {
      query.value = ''
      category.value = collection
    }
    await nextTick()
    if (collection !== undefined) {
      const target = navigation.trigger.ownerDocument.querySelector<HTMLElement>(
        '[data-storefront-catalog]',
      )
      if (target) {
        target.focus({ preventScroll: true })
        target.scrollIntoView({ block: 'start' })
        return
      }
    }
    if (navigation.trigger.isConnected) {
      navigation.trigger.focus({ preventScroll: true })
      navigation.trigger.ownerDocument.defaultView?.scrollTo({
        top: navigation.scrollY,
        behavior: 'instant',
      })
    }
  }

  const query = ref('')
  const category = ref('')
  const showFullCatalog = ref(false)

  function resetPage() {
    query.value = ''
    category.value = ''
    showFullCatalog.value = false
    productNavigation.value = undefined
    syncCheckoutPage()
  }

  function openCollection(collection?: string) {
    const destination = catalog.value
    query.value = ''
    category.value =
      destination && collection && catalogCategories(destination).includes(collection)
        ? collection
        : ''
    showFullCatalog.value = Boolean(destination && collection === '')
  }

  function reset() {
    resetPage()
    checkout.clearDirectCheckout()
    checkout.clearBag()
    checkout.setDeliveryLocation({})
  }

  return {
    ...checkout,
    preview,
    catalogId,
    hasSearch,
    brand,
    query,
    category,
    showFullCatalog,
    openCollection,
    startDirectCheckout,
    activeProduct,
    productCards,
    productSlug,
    findProductPage,
    openProduct,
    closeProduct,
    reset,
    resetPage,
  }
}

export const storefrontKey: InjectionKey<ReturnType<typeof createStorefront>> = Symbol('storefront')

export function provideStorefront(
  layout: Readonly<Ref<BuilderPage>>,
  preview: Ref<boolean>,
  pages: Readonly<Ref<BuilderPage[]>>,
  catalogProducts: Readonly<Ref<CatalogProduct[]>>,
  routedProduct: Readonly<Ref<string | undefined>> = ref(undefined),
) {
  const storefront = createStorefront(layout, preview, pages, catalogProducts, routedProduct)
  provide(storefrontKey, storefront)
  return storefront
}

type ProductCardScope = ReturnType<typeof readProductCard> & {
  id: string
  catalogProductId?: string
}
export const productCardKey: InjectionKey<ComputedRef<ProductCardScope>> = Symbol('product card')
export const productPageKey: InjectionKey<boolean> = Symbol('product page')
export const storefrontCheckoutKey: InjectionKey<
  (item?: OrderItem, step?: 'bag' | 'delivery') => void
> = Symbol('storefront checkout')

export interface CatalogScope {
  query: Ref<string>
  category: Ref<string>
  showAll: Ref<boolean>
  showLimit: Ref<boolean>
  canClear: Ref<boolean>
  count: Ref<number>
  shown: Ref<number>
  preview: Ref<boolean>
  editorial: Ref<boolean>
  clear: () => void
}

export const catalogKey: InjectionKey<CatalogScope | null> = Symbol('catalog')
