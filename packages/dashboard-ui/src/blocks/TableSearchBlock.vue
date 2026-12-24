<script setup lang="ts">
import { computed, inject } from 'vue'
import { pageRuntimeKey } from '@ui-builder/vue-runtime/page-runtime'
import { tableSearchKey } from '../table-scope'
import { useDebouncedSearch } from '@ui-builder/vue-runtime/search'

const props = defineProps<{ text: string; searchDelay?: number; searchTarget?: string }>()

const local = inject(tableSearchKey)
const runtime = inject(pageRuntimeKey)

const target = computed(() =>
  props.searchTarget ? runtime?.searchTargets.get(props.searchTarget)?.query : local,
)

const { draft, commit } = useDebouncedSearch(target, () => props.searchDelay ?? 250)
</script>

<template>
  <label class="dashboard-table-search">
    <span class="sr-only">{{ text || 'Search table' }}</span>
    <input
      v-model="draft"
      :disabled="!target"
      type="search"
      :placeholder="text || 'Search table'"
      @keydown.enter.prevent="!$event.isComposing && commit()"
    />
  </label>
</template>
