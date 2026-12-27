import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { createDeliveryLocationStore } from '@ui-builder/commerce/deliveryFields'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import { hasCheckout } from '@ui-builder/commerce/checkoutLayers'
import type { LayoutNode } from '@ui-builder/core/layout'
import { flattenStorefrontLayers, readProductCard } from '@ui-builder/commerce/marketplaceLayers'
import type { BuilderPage } from '@ui-builder/project-preset'
import { readCheckoutPrice, type CheckoutProduct } from '@ui-builder/commerce/checkoutInventory'
import { prototypeStock } from '@ui-builder/commerce/prototype-checkout'
import { isBagQuantity, isCheckoutSku, readSavedBag } from '@ui-builder/commerce/shoppingBag'
import { usePrototypeCommerce, type OrderItem } from './usePrototypeCommerce'

type StorefrontCheckoutOptions = {
  pageId: () => string
  preview: Readonly<Ref<boolean>>
  pages: Readonly<Ref<BuilderPage[]>>
  pageLayers: Readonly<Ref<LayoutNode[]>>
  projectLayers: Readonly<Ref<LayoutNode[]>>
  catalogProducts: Readonly<Ref<CatalogProduct[]>>
}

function isBagButton(node: LayoutNode) {
  return node.type === 'button' && node.props.action?.kind === 'openBag'
}

function isCheckoutButton(node: LayoutNode) {
  return node.type === 'button' && node.props.action?.kind === 'checkout'
}

function findCheckoutPageId(
  pages: BuilderPage[],
  pageLayers: LayoutNode[],
  bag: LayoutNode | undefined,
) {
  const bagAction = bag?.props.action
  const bagPage =
    bagAction?.kind === 'openBag' ? pages.find((page) => page.id === bagAction.target) : undefined
  const sourceLayers = bagPage ? flattenStorefrontLayers(bagPage.nodes) : pageLayers
  const action = sourceLayers.find(isCheckoutButton)?.props.action
  const checkoutPages = pages.filter((page) => hasCheckout(page.nodes))

  if (action?.kind === 'checkout') {
    return checkoutPages.find((page) => page.id === action.target)?.id
  }
  if (checkoutPages.length === 1) return checkoutPages[0].id
}

function readQuantities(key: string) {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return new Map(readSavedBag(saved).map(({ sku, quantity }) => [sku, quantity]))
  } catch {
    return new Map<string, number>()
  }
}

export function useStorefrontCheckout({
  pageId,
  preview,
  pages,
  pageLayers,
  projectLayers,
  catalogProducts,
}: StorefrontCheckoutOptions) {
  const bag = computed(
    () => pageLayers.value.find(isBagButton) ?? projectLayers.value.find(isBagButton),
  )
  const enabled = computed(() =>
    Boolean(
      bag.value ||
      projectLayers.value.some(
        (node) =>
          node.type === 'cartItems' || node.type === 'checkoutForm' || isCheckoutButton(node),
      ),
    ),
  )
  const checkoutPageId = computed(() =>
    findCheckoutPageId(pages.value, pageLayers.value, bag.value),
  )

  const projectStorageKey = computed(() => 'ui-builder:demo-bag:' + (pages.value[0]?.id ?? 'home'))
  const storageKey = projectStorageKey.value
  const locationKey = computed(() => projectStorageKey.value + ':delivery-location')
  let locationStore = createDeliveryLocationStore(locationKey.value)
  const deliveryLocation = shallowRef(locationStore.read())

  watch(locationKey, (key) => {
    locationStore = createDeliveryLocationStore(key)
    deliveryLocation.value = locationStore.read()
  })

  function setDeliveryLocation(input: unknown) {
    const location = locationStore.write(input)
    if (!location) return false

    deliveryLocation.value = location
    return true
  }

  const quantities = ref(readQuantities(storageKey))
  const catalogBySku = computed(
    () =>
      new Map(
        catalogProducts.value.filter(({ sku }) => sku).map((product) => [product.sku, product]),
      ),
  )
  const inventory = computed(() => {
    const entries = new Map<string, CheckoutProduct & { thumbnail?: string }>()
    const products = new Map(catalogProducts.value.map((product) => [product.id, product]))
    for (const node of projectLayers.value) {
      if (node.type !== 'container' || node.props.layout !== 'product') continue
      const card = readProductCard(node.children, node.name)
      const linked = products.get(node.props.catalogProductId ?? '')
      const price = readCheckoutPrice(linked?.price || card.price)
      if (!isCheckoutSku(card.sku) || price === undefined || entries.has(card.sku)) continue

      const catalogProduct = catalogBySku.value.get(card.sku) ?? linked
      entries.set(card.sku, {
        name: linked?.name || card.title,
        price,
        stock: prototypeStock,
        thumbnail:
          catalogProduct?.photo.source ||
          card.image?.imageSource ||
          catalogProduct?.gallery[0]?.source,
      })
    }
    return Object.fromEntries(entries)
  })
  const commerce = usePrototypeCommerce(inventory, storageKey + ':receipt')

  function saveQuantities() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(
          [...quantities.value].map(([sku, quantity]) => ({ sku, quantity, name: '' })),
        ),
      )
    } catch {
      // The current preview can still use the bag.
    }
  }
  const purchasableSkus = computed(
    () =>
      new Set(
        projectLayers.value
          .filter((node) => node.type === 'productBuy')
          .map(({ props }) => props.sku),
      ),
  )
  function productName(sku: string, fallback?: string) {
    return catalogBySku.value.get(sku)?.name ?? fallback ?? commerce.product(sku)?.name
  }

  const cart = computed(() =>
    [...quantities.value].flatMap(([sku, quantity]) => {
      const product = commerce.product(sku)
      if (!product || !purchasableSkus.value.has(sku)) return []

      return [
        {
          sku,
          quantity,
          ...product,
          name: catalogBySku.value.get(sku)?.name ?? product.name,
          thumbnail: inventory.value[sku]?.thumbnail,
        },
      ]
    }),
  )
  const count = computed(() => cart.value.reduce((total, item) => total + item.quantity, 0))
  const canCheckout = computed(
    () =>
      cart.value.length > 0 &&
      cart.value.every(({ quantity, stock }) => isBagQuantity(quantity) && quantity <= stock),
  )

  function hasStockFor(sku: string, quantity: number) {
    return quantity <= (commerce.product(sku)?.stock ?? 0)
  }

  function quantity(sku: string) {
    return quantities.value.get(sku) ?? 0
  }

  function changeQuantity(sku: string, delta: number) {
    if (!preview.value || !enabled.value || !Number.isSafeInteger(delta) || !delta) return

    const nextQuantity = quantity(sku) + delta
    if (nextQuantity <= 0) {
      quantities.value.delete(sku)
      saveQuantities()
      return
    }

    if (isBagQuantity(nextQuantity) && (delta < 0 || hasStockFor(sku, nextQuantity))) {
      quantities.value.set(sku, nextQuantity)
      saveQuantities()
    }
  }

  function clearBag() {
    quantities.value.clear()
    saveQuantities()
  }

  const directCheckout = shallowRef<{ pageId: string; item: OrderItem }>()
  const checkoutItem = computed(() =>
    preview.value && directCheckout.value?.pageId === pageId()
      ? directCheckout.value.item
      : undefined,
  )

  function setDirectCheckout(destination: string, item: OrderItem) {
    if (!isBagQuantity(item.quantity) || !hasStockFor(item.sku, item.quantity)) return false

    directCheckout.value = { pageId: destination, item }
    return true
  }

  function clearDirectCheckout() {
    directCheckout.value = undefined
  }

  function syncCheckoutPage() {
    if (directCheckout.value?.pageId !== pageId()) clearDirectCheckout()
  }

  watch(preview, (active) => {
    if (!active) clearDirectCheckout()
  })

  return {
    enabled,
    bag,
    commerce,
    deliveryLocation,
    setDeliveryLocation,
    productName,
    cart,
    count,
    canCheckout,
    changeQuantity,
    quantity,
    clearBag,
    checkoutPageId,
    checkoutItem,
    setDirectCheckout,
    clearDirectCheckout,
    syncCheckoutPage,
  }
}
