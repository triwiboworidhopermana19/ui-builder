<script setup lang="ts">
import { inject } from 'vue'
import { catalogKey } from '../storefront'

defineProps<{ text: string; targetCategory?: string }>()
const catalog = inject(catalogKey, null)
</script>

<template>
  <button
    type="button"
    class="catalog-chip"
    :aria-pressed="catalog?.category.value === (targetCategory?.trim() ?? '')"
    :disabled="!catalog?.preview.value"
    @click="catalog && (catalog.category.value = targetCategory?.trim() ?? '')"
  >
    {{ text }}
  </button>
</template>
