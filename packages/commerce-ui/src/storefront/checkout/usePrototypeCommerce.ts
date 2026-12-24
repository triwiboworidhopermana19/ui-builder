import { computed, type Ref } from 'vue'
import type { CheckoutInventory, CheckoutProduct } from '@ui-builder/commerce/checkoutInventory'
import {
  placePrototypeOrder,
  prototypeShipping,
  readLastPrototypeOrder,
} from '@ui-builder/commerce/prototype-checkout'
import { calculateShippingFee } from '@ui-builder/commerce/shippingPolicy'
import type { OrderItem } from '@ui-builder/commerce/shoppingBag'

export type { Delivery } from '@ui-builder/commerce/deliveryFields'
export type { OrderItem } from '@ui-builder/commerce/shoppingBag'
export type { OrderReceipt } from '@ui-builder/commerce/orderResponses'
export type StoreProduct = CheckoutProduct

export { formatCheckoutMoney as formatMoney } from '@ui-builder/commerce/checkoutInventory'

export function usePrototypeCommerce(
  inventory: Readonly<Ref<CheckoutInventory>>,
  receiptKey: string,
) {
  function product(sku: string) {
    const entries = inventory.value
    return Object.hasOwn(entries, sku) ? entries[sku] : undefined
  }

  function priceOrder(items: OrderItem[]) {
    const subtotal = items.reduce(
      (sum, item) => sum + (product(item.sku)?.price ?? 0) * item.quantity,
      0,
    )
    const shipping = calculateShippingFee(prototypeShipping, subtotal, items.length > 0)
    return { subtotal, shipping, total: subtotal + shipping }
  }

  return {
    product,
    priceOrder,
    lastDemoOrder: () => readLastPrototypeOrder(receiptKey),
    placeOrder: (items: OrderItem[]) => placePrototypeOrder(inventory.value, items, receiptKey),
    shipping: computed(() => prototypeShipping),
  }
}
