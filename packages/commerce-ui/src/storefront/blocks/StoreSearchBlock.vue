<script setup lang="ts">
import { computed, inject } from 'vue'
import { catalogKey, storefrontKey } from '../storefront'
import StoreIcon from '../StoreIcon.vue'

import { pageRuntimeKey } from '@ui-builder/vue-runtime/page-runtime'
import { useDebouncedSearch } from '@ui-builder/vue-runtime/search'

const props = defineProps<{ text: string; searchDelay?: number; searchTarget?: string }>()
const storefront = inject(storefrontKey)
const catalog = inject(catalogKey, null)
const runtime = inject(pageRuntimeKey)
const active = computed(() =>
  Boolean(runtime?.preview.value || catalog?.preview.value || storefront?.preview.value),
)
const target = computed(() => {
  if (!active.value) return
  if (props.searchTarget) return runtime?.searchTargets.get(props.searchTarget)
  return catalog ?? (storefront?.catalogId.value ? storefront : undefined)
})
const query = computed(() => target.value?.query)
const { draft: search, commit } = useDebouncedSearch(query, () => props.searchDelay ?? 250)

function submit(event: Event) {
  if (!query.value || ('isComposing' in event && event.isComposing)) return
  const category = target.value?.category
  if (category) category.value = ''
  commit()
  if (!catalog && !props.searchTarget)
    (event.currentTarget as HTMLElement).ownerDocument
      .querySelector<HTMLElement>('[data-storefront-catalog]')
      ?.focus()
}
</script>

<template>
  <div role="search" class="store-search">
    <input
      v-model="search"
      type="search"
      aria-label="Search marketplace"
      :placeholder="text"
      :disabled="!query"
      @keydown.enter.prevent="submit"
    />
    <button type="button" aria-label="Search" :disabled="!query" @click="submit">
      <StoreIcon name="search" />
    </button>
  </div>
</template>
