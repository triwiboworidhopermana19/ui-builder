<script setup lang="ts">
import { computed, inject } from 'vue'
import { formatMoney, type OrderItem } from '../checkout/usePrototypeCommerce'
import { storefrontKey } from '../storefront'

const props = defineProps<{ text: string; items?: OrderItem[] }>()
const storefront = inject(storefrontKey)
const items = computed(() => {
  const direct = storefront?.checkoutItem.value
  return props.items ?? (direct ? [direct] : (storefront?.cart.value ?? []))
})
const totals = computed(() => storefront?.commerce.priceOrder(items.value))
function amount(value: number | undefined) {
  return storefront?.preview.value && value !== undefined ? formatMoney(value) : '—'
}
</script>

<template>
  <div v-if="items.length || !storefront?.preview.value" class="grid gap-3">
    <h2 v-if="text" class="m-0 text-lg font-semibold">{{ text }}</h2>
    <dl class="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm">
      <dt>Subtotal</dt>
      <dd class="m-0 text-right">{{ amount(totals?.subtotal) }}</dd>
      <dt>Delivery</dt>
      <dd class="m-0 text-right">
        {{
          storefront?.preview.value && totals?.shipping === 0 && items.length
            ? 'Free'
            : amount(totals?.shipping)
        }}
      </dd>
      <dt class="border-t border-edge pt-2 font-semibold">Total</dt>
      <dd class="m-0 border-t border-edge pt-2 text-right font-semibold">
        {{ amount(totals?.total) }}
      </dd>
    </dl>
  </div>
</template>
