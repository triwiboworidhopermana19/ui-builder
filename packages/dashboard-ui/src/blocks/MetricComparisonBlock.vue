<script setup lang="ts">
import { computed } from 'vue'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import { formatDashboardComparison } from '@ui-builder/dashboard/dashboardData'
import { useDashboard } from '../dashboard-scope'

const props = withDefaults(
  defineProps<{ text: string; dashboardMetric?: BlockProps['dashboardMetric'] }>(),
  {
    dashboardMetric: 'orders',
  },
)

const dashboard = useDashboard()
const comparison = computed(() => {
  const report = dashboard?.value?.report.value
  const fallback = { text: props.text, tone: 'neutral' }
  if (!report || props.dashboardMetric === 'manual') {
    return fallback
  }

  return (
    formatDashboardComparison(report.totals, report.previousTotals, props.dashboardMetric) ??
    fallback
  )
})
</script>

<template>
  <p class="dashboard-metric-comparison" :data-tone="comparison.tone">{{ comparison.text }}</p>
</template>
