<script setup lang="ts">
import { inject } from 'vue'
import { catalogKey } from '../storefront'

defineProps<{ text: string; description?: string }>()
const catalog = inject(catalogKey, null)
</script>

<template>
  <div
    v-if="catalog"
    class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"
    :class="{ 'justify-center': catalog.editorial.value }"
  >
    <p class="m-0 text-muted" role="status">
      <template v-if="catalog.shown.value < catalog.count.value"
        >Showing {{ catalog.shown.value }} of
      </template>
      {{ catalog.count.value }} {{ catalog.count.value === 1 ? 'product' : 'products' }}
      <template v-if="catalog.query.value.trim()"> for “{{ catalog.query.value.trim() }}”</template>
    </p>
    <button
      v-if="catalog.showLimit.value"
      type="button"
      class="cursor-pointer rounded border-0 bg-transparent py-1 font-semibold text-accent hover:text-ink focus-visible:outline-2"
      :aria-expanded="catalog.showAll.value"
      @click="catalog.showAll.value = !catalog.showAll.value"
    >
      {{ catalog.showAll.value ? description : text }}
      <span v-if="!catalog.showAll.value" aria-hidden="true">→</span>
    </button>
    <button
      v-if="catalog.canClear.value"
      type="button"
      class="cursor-pointer border-0 bg-transparent font-semibold text-accent hover:text-ink"
      @click="catalog.clear"
    >
      Clear filters
    </button>
  </div>
  <p v-else class="m-0 text-sm text-muted">Catalog results</p>
</template>
