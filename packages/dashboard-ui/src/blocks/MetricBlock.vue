<script setup lang="ts">
import { computed } from 'vue'
import { useDashboard } from '../dashboard-scope'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'

const props = withDefaults(
  defineProps<{
    text: string
    description?: string
    metricChange?: string
    metricComparison?: string
    dashboardMetric?: BlockProps['dashboardMetric']
    metricStatus?: BlockProps['metricStatus']
  }>(),
  { metricStatus: 'neutral' },
)

const dashboard = useDashboard()
const value = computed(() => {
  const source = props.dashboardMetric

  return source && source !== 'manual'
    ? (dashboard?.value?.metrics.value[source] ?? props.text)
    : props.text
})

const statusClasses = {
  positive: 'bg-[#e1f2e9] text-[#17553c]',
  negative: 'bg-[#fae5e3] text-[#8f2927]',
  neutral: 'bg-control text-muted',
}
</script>

<template>
  <dl class="analytics-panel flex flex-col gap-2">
    <dt class="text-sm font-semibold text-muted">
      {{ description || 'Metric' }}
      <span v-if="$slots.icon" class="store-dashboard-metric-icon"><slot name="icon" /></span>
    </dt>
    <dd
      class="m-0 text-[clamp(1.55rem,4vw,2.25rem)] leading-tight font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere]"
    >
      {{ value }}
      <slot />
    </dd>
    <dd
      v-if="metricChange || metricComparison"
      class="m-0 flex flex-wrap items-center gap-2 text-xs text-muted"
    >
      <span
        v-if="metricChange"
        class="rounded-full px-2 py-1 font-semibold tabular-nums"
        :class="statusClasses[metricStatus]"
        >{{ metricChange }}</span
      >
      <span v-if="metricComparison">{{ metricComparison }}</span>
    </dd>
  </dl>
</template>
