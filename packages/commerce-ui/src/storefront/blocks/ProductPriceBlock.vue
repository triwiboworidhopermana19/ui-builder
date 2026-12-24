<script setup lang="ts">
import { computed, inject } from 'vue'
import { formatMoney } from '../checkout/usePrototypeCommerce'
import { productCardKey, storefrontKey } from '../storefront'

const props = defineProps<{ text: string }>()
const product = inject(productCardKey, null)
const storefront = inject(storefrontKey)
const price = computed(() => {
  const sku = product?.value.sku
  const item = sku && storefront?.commerce.product(sku)
  return item ? formatMoney(item.price) : props.text
})
</script>

<template>
  <p class="m-0 text-sm font-medium tabular-nums">{{ price }}</p>
</template>
