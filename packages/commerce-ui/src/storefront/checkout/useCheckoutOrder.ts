import { computed, inject, reactive, ref, watch } from 'vue'
import type { Delivery, OrderItem, OrderReceipt } from './usePrototypeCommerce'
import { storefrontKey } from '../storefront'

import {
  deliveryFields,
  deliveryLocationFields,
  validateDelivery,
} from '@ui-builder/commerce/deliveryFields'
import { isBagQuantity } from '@ui-builder/commerce/shoppingBag'

export function useCheckoutOrder(mode: 'dialog' | 'page' = 'dialog') {
  const storefront = inject(storefrontKey)
  const receipt = ref<OrderReceipt>()
  const dialogItem = ref<OrderItem>()
  const directItem = computed(() =>
    mode === 'page' ? storefront?.checkoutItem.value : dialogItem.value,
  )
  const error = ref('')
  const submitting = ref(false)
  const delivery = reactive<Delivery>({
    name: '',
    email: '',
    address: '',
    city: '',
    postalCode: '',
  })

  watch(
    () => storefront?.deliveryLocation.value,
    (location, previous) => {
      for (const { key } of deliveryLocationFields) {
        if (delivery[key] === (previous?.[key] ?? '')) {
          delivery[key] = location?.[key] ?? ''
        }
      }
    },
    { immediate: true },
  )

  function updateDeliveryField(field: keyof Delivery, value: string) {
    delivery[field] = value
  }

  const cart = computed(() => storefront?.cart.value ?? [])
  const items = computed(() =>
    directItem.value
      ? [directItem.value]
      : cart.value.map(({ sku, quantity }) => ({ sku, quantity })),
  )
  const canOrder = computed(
    () =>
      storefront?.preview.value &&
      items.value.length > 0 &&
      items.value.every(
        ({ sku, quantity }) =>
          isBagQuantity(quantity) && quantity <= (storefront.commerce.product(sku)?.stock ?? 0),
      ),
  )

  function reset(item?: OrderItem) {
    dialogItem.value = item
    receipt.value = undefined
    error.value = ''
  }
  if (mode === 'page') watch(directItem, () => reset())

  function placeOrder(form: HTMLFormElement) {
    if (!storefront || submitting.value || !canOrder.value) return false
    if (!form.reportValidity()) return false

    const validation = validateDelivery(delivery)
    if (!validation.success) {
      error.value = validation.message
      form.querySelector<HTMLInputElement>(`input[name="${validation.field}"]`)?.focus()
      return false
    }

    const lines = items.value
    const purchase = directItem.value
    error.value = ''
    submitting.value = true
    try {
      const confirmation = storefront.commerce.placeOrder(lines)
      if (!purchase) storefront.clearBag()
      if (purchase !== directItem.value) return false
      receipt.value = confirmation
      for (const field of deliveryFields) delivery[field.key] = ''
      for (const { key } of deliveryLocationFields) {
        delivery[key] = storefront.deliveryLocation.value[key]
      }
      return true
    } catch (failure) {
      if (purchase !== directItem.value) return false
      error.value = failure instanceof Error ? failure.message : 'The order could not be placed.'
      return false
    } finally {
      submitting.value = false
    }
  }

  return {
    receipt,
    error,
    submitting,
    delivery,
    updateDeliveryField,
    directItem,
    cart,
    items,
    canOrder,
    reset,
    placeOrder,
  }
}
