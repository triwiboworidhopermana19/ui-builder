<script setup lang="ts">
import { inject, nextTick, useTemplateRef } from 'vue'
import { storefrontKey } from '../storefront'
import { useCheckoutOrder } from '../checkout/useCheckoutOrder'
import CheckoutDeliveryForm from '../checkout/CheckoutDeliveryForm.vue'
import OrderReceiptDetails from '../checkout/OrderReceiptDetails.vue'

defineProps<{ text: string; description?: string }>()
const storefront = inject(storefrontKey)
const confirmation = useTemplateRef('confirmation')
const {
  items,
  directItem,
  receipt,
  submitting,
  delivery,
  updateDeliveryField,
  canOrder,
  error,
  placeOrder,
} = useCheckoutOrder('page')

async function submitOrder(form: HTMLFormElement) {
  if (!placeOrder(form)) return
  await nextTick()
  confirmation.value?.focus()
}
</script>

<template>
  <section v-if="receipt" class="grid gap-3">
    <h2 ref="confirmation" tabindex="-1" class="m-0 text-xl font-semibold">Demo order placed</h2>
    <OrderReceiptDetails :receipt="receipt" />
  </section>
  <CheckoutDeliveryForm
    v-else
    :delivery="delivery"
    :disabled="submitting || !storefront?.preview.value"
    :error="error"
    :payment-text="description"
    aria-label="Delivery details"
    @submit="submitOrder"
    @update-field="updateDeliveryField"
  >
    <template #beforeFields>
      <p
        v-if="storefront?.preview.value && !items.length"
        class="m-0 text-sm text-muted"
        role="status"
      >
        Add an item to your bag to check out.
        <span v-if="storefront.commerce.lastDemoOrder()" class="block wrap-anywhere">
          Last demo order {{ storefront.commerce.lastDemoOrder() }}
        </span>
      </p>
      <p v-if="directItem" class="m-0 rounded-md bg-control p-3 text-sm">
        {{ directItem.quantity }} × {{ storefront?.productName(directItem.sku) }}
      </p>
    </template>
    <template #afterFields> </template>
    <template #actions="{ submit }">
      <button
        type="submit"
        :disabled="submitting || !canOrder"
        class="min-h-10 cursor-pointer rounded-lg bg-accent px-3 text-sm font-semibold text-white disabled:opacity-60"
        @click.prevent="submit"
      >
        {{ submitting ? 'Placing demo order…' : 'Place demo order' }}
      </button>
    </template>
  </CheckoutDeliveryForm>
</template>
