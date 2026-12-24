<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useDashboard } from '../dashboard-scope'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import {
  chartValueFormatters,
  createAnalyticsChartOptions,
  defaultChartColors,
} from '@ui-builder/dashboard/analyticsChartOptions'
import { selectAnalyticsChartRows, selectAnalyticsChartSubtitle } from './analytics-chart-model'
import { useAnalyticsChart } from './useAnalyticsChart'

const props = withDefaults(
  defineProps<{
    text: string
    description?: string
    dataRows?: string
    chartKind?: BlockProps['chartKind']
    chartCurrency?: string
    dashboardChart?: BlockProps['dashboardChart']
    shaded?: boolean
    bareData?: boolean
  }>(),
  { dataRows: '', chartKind: 'line', dashboardChart: 'manual' },
)

const dashboard = useDashboard()
const rows = computed(() =>
  selectAnalyticsChartRows(props.dataRows, props.dashboardChart, dashboard?.value),
)
const subtitle = computed(() =>
  selectAnalyticsChartSubtitle(props.description, props.dashboardChart, dashboard?.value),
)
const title = computed(() => props.text || 'Chart')

const donut = computed(() => props.chartKind === 'donut')
const plot = useTemplateRef<HTMLDivElement>('plot')

const showPercent = computed(
  () => Boolean(dashboard?.value) && props.dashboardChart === 'conversion',
)
const formatters = computed(() => chartValueFormatters(props.chartCurrency, showPercent.value))

const positiveRows = computed(() => rows.value.filter(({ value }) => value > 0))
const plotHasData = computed(() => (donut.value ? positiveRows.value : rows.value).length > 0)

const accent = computed(() => dashboard?.value?.palette.value.accent ?? '#246346')
const ink = computed(() => dashboard?.value?.palette.value.text ?? '#52635a')
const colors = computed(() => [
  accent.value,
  ...(dashboard?.value?.palette.value.chartColors ?? defaultChartColors),
])

const options = computed(() =>
  createAnalyticsChartOptions({
    rows: rows.value,
    chartKind: props.chartKind,
    title: title.value,
    accent: accent.value,
    ink: ink.value,
    colors: colors.value,
    shaded: props.shaded || Boolean(dashboard?.value),
    ...formatters.value,
  }),
)

const unavailable = useAnalyticsChart(plot, options, donut)
</script>

<template>
  <figure :class="bareData ? 'm-0 min-w-0' : 'analytics-panel dashboard-chart-panel'">
    <figcaption :class="bareData ? 'sr-only' : 'mb-4'">
      <span class="block font-semibold [overflow-wrap:anywhere]">{{ title }}</span>
      <span v-if="subtitle" class="mt-1 block text-sm text-muted [overflow-wrap:anywhere]">{{
        subtitle
      }}</span>
    </figcaption>
    <div
      v-if="plotHasData"
      ref="plot"
      class="analytics-chart-plot h-52 min-w-0 sm:h-60"
      aria-hidden="true"
    ></div>
    <p v-else class="m-0 rounded-lg bg-control p-3 text-sm text-muted">
      {{
        donut ? 'Add positive values to display the breakdown.' : 'No chart data for this period.'
      }}
    </p>
    <p v-if="unavailable" class="text-sm text-muted" role="status">
      Chart unavailable. Values are listed below.
    </p>
    <ul v-if="donut && positiveRows.length" class="dashboard-chart-legend m-0 list-none p-0">
      <li v-for="({ label }, index) in positiveRows" :key="index">
        <span :style="{ backgroundColor: colors[index % colors.length] }"></span>{{ label }}
      </li>
    </ul>
    <details v-if="rows.length" class="mt-3 text-xs text-muted">
      <summary class="w-fit cursor-pointer font-semibold text-accent">View chart data</summary>
      <ul class="mt-2 mb-0 grid list-none gap-1 p-0">
        <li
          v-for="(point, index) in rows"
          :key="index"
          class="flex justify-between gap-3 border-t border-edge py-1 [overflow-wrap:anywhere]"
        >
          <span>{{ point.label }}</span><span class="tabular-nums">{{
            formatters.formatValue(point.value)
          }}</span>
        </li>
      </ul>
    </details>
  </figure>
</template>
