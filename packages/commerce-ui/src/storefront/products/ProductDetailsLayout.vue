<script setup lang="ts">
import { inject } from 'vue'
import { productCardKey, productPageKey, storefrontKey } from '../storefront'

defineProps<{ text: string; preview?: boolean }>()
const product = inject(productCardKey, null)
const productPage = inject(productPageKey, false)
const storefront = inject(storefrontKey)

function openDetails(event: MouseEvent) {
  if (product) storefront?.openProduct(product.value.id, event.currentTarget as HTMLElement)
}
</script>

<template>
  <section v-if="productPage || !preview || !product" class="min-w-0">
    <h2 v-if="text" class="m-0 mb-2 text-base font-semibold">{{ text }}</h2>
    <slot />
  </section>
  <div v-else>
    <button
      type="button"
      class="toolbar-button text-sm"
      :aria-label="`View details for ${product.title}`"
      @click="openDetails"
    >
      {{ text || 'Product details' }}
    </button>
  </div>
</template>
