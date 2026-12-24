<script setup lang="ts">
import { inject } from 'vue'
import { formatMoney, type OrderReceipt } from './usePrototypeCommerce'
import { storefrontKey } from '../storefront'

defineProps<{ receipt: OrderReceipt }>()
const storefront = inject(storefrontKey)
</script>

<template>
  <div class="grid gap-2 text-sm">
    <p class="m-0">Demo order number</p>
    <p class="m-0 font-mono wrap-anywhere">{{ receipt.id }}</p>
    <ul class="m-0 grid list-none gap-2 rounded-lg bg-control p-3">
      <li
        v-for="line in receipt.lines"
        :key="line.sku"
        class="flex flex-wrap justify-between gap-x-3"
      >
        <span
          >{{ line.quantity }} ×
          {{ storefront?.productName(line.sku, line.name) ?? line.name }}</span
        >
        <span>{{ formatMoney(line.quantity * line.price) }}</span>
      </li>
    </ul>
    <p class="m-0 font-semibold">Demo total {{ formatMoney(receipt.total) }}</p>
  </div>
</template>
