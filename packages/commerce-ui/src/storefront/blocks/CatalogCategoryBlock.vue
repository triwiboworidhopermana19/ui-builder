<script setup lang="ts">
import { computed, inject } from 'vue'
import { catalogKey, storefrontKey } from '../storefront'

const props = defineProps<{ text: string; targetCategory?: string }>()
const catalog = inject(catalogKey, null)
const storefront = inject(storefrontKey)
const target = computed(() => catalog ?? (storefront?.catalogId.value ? storefront : undefined))

function selectCategory(event: MouseEvent) {
  if (!target.value) return

  target.value.category.value = props.targetCategory?.trim() ?? ''
  const control = event.currentTarget as HTMLElement
  const disclosure = control.closest<HTMLDetailsElement>('nav details')

  if (!catalog && disclosure?.open) {
    disclosure.open = false
    disclosure.querySelector('summary')?.focus()
  }
}
</script>

<template>
  <button
    type="button"
    class="catalog-chip"
    :aria-pressed="target?.category.value === (targetCategory?.trim() ?? '')"
    :disabled="!target?.preview.value"
    @click="selectCategory"
  >
    {{ text }}
  </button>
</template>
