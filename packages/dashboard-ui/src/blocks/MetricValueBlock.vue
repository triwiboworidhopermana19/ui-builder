<script setup lang="ts">
import { computed } from 'vue'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import { useDashboard } from '../dashboard-scope'

const props = withDefaults(
  defineProps<{
    text: string
    dashboardMetric?: BlockProps['dashboardMetric']
    size?: BlockProps['size']
  }>(),
  { dashboardMetric: 'manual', size: 'large' },
)

const dashboard = useDashboard()
const value = computed(() =>
  props.dashboardMetric === 'manual'
    ? props.text
    : (dashboard?.value?.metrics.value[props.dashboardMetric] ?? props.text),
)

const sizes = { small: 'text-xl', medium: 'text-2xl', large: 'text-4xl' }
</script>

<template>
  <p class="m-0 leading-tight font-semibold tracking-tight tabular-nums" :class="sizes[size]">
    {{ value }}
  </p>
</template>
