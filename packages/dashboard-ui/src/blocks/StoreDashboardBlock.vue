<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import { conversion } from '@ui-builder/dashboard/dashboardData'
import { dashboardPeriods, type DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { useDashboardReport } from '../useDashboardReport'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import AnalyticsChartBlock from '../charts/AnalyticsChartBlock.vue'
import DataTableBlock from './DataTableBlock.vue'
import DashboardViewNavigation from '../DashboardViewNavigation.vue'
import MetricBlock from './MetricBlock.vue'

const props = withDefaults(
  defineProps<{
    text: string
    description?: string
    dataRows?: string
    chartKind?: BlockProps['chartKind']
  }>(),
  { dataRows: '', chartKind: 'line' },
)

const { view, period, report, periodLabel, metrics, trend } = useDashboardReport(
  () => props.dataRows,
)

const query = ref('')
const queryId = useId()

const showOrders = computed(() => view.value === 'Orders')

const orderedMetrics = computed(() => {
  const sessions = { label: 'Sessions', icon: 'chart', value: metrics.value.sessions } as const
  const orders = { label: 'Orders', icon: 'storefront', value: metrics.value.orders } as const
  const rate = {
    label: 'Conversion rate',
    icon: 'metric',
    value: metrics.value.conversion,
  } as const

  return showOrders.value ? [orders, sessions, rate] : [sessions, orders, rate]
})

const sparkBars = computed(() => {
  const values = trend.value.slice(-12).map(({ value }) => value)
  const max = Math.max(1, ...values)

  return values.map((value) => 12 + (value / max) * 88)
})

const chartRows = computed(() =>
  trend.value.map(({ label, value }) => [label, value].join(' | ')).join('\n'),
)

const headers = {
  Overview: ['Channel', 'Sessions', 'Orders', 'Conversion %'],
  Traffic: ['Channel', 'Sessions', 'Traffic share %'],
  Orders: ['Channel', 'Orders', 'Conversion %'],
}

const channels = computed(() => {
  const needle = query.value.trim().toLowerCase()

  return report.value.channels.filter(([label]) => label.toLowerCase().includes(needle))
})

function channelCells(label: string, sessions: number, orders: number) {
  if (view.value === 'Traffic') {
    const totalSessions = report.value.totals.sessions
    const share = totalSessions ? ((sessions / totalSessions) * 100).toFixed(2) : ''

    return [label, String(sessions), share]
  }

  const rate = conversion(sessions, orders)?.toFixed(2) ?? ''

  if (showOrders.value) {
    return [label, String(orders), rate]
  }

  return [label, String(sessions), String(orders), rate]
}

const tableRows = computed(() => {
  const rows = channels.value.map(([label, { sessions, orders }]) =>
    channelCells(label, sessions, orders),
  )

  return [headers[view.value], ...rows].map((row) => row.join(' | ')).join('\n')
})

function showView(next: DashboardView) {
  view.value = next
  query.value = ''
}
</script>

<template>
  <section class="store-dashboard" aria-label="Store dashboard">
    <DashboardViewNavigation :brand="text || 'Store dashboard'" :active="view" @select="showView" />

    <div class="store-dashboard-content">
      <nav class="store-dashboard-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li>
            <span v-if="view === 'Overview'">Analytics</span>
            <button v-else type="button" @click="showView('Overview')">Analytics</button>
          </li>
          <li aria-current="page">
            <WorkspaceIcon name="chevron" />
            {{ view }}
          </li>
        </ol>
      </nav>
      <div class="store-dashboard-page">
        <header class="store-dashboard-heading">
          <div>
            <h2>{{ view }}</h2>
            <p v-if="description">{{ description }}</p>
          </div>
          <label class="store-dashboard-period">
            <WorkspaceIcon name="calendar" />
            <span class="sr-only">Date range</span>
            <select v-model="period">
              <option v-for="option in dashboardPeriods" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </label>
        </header>
        <template v-if="report.daily.length">
          <div class="store-dashboard-metrics">
            <MetricBlock
              v-for="(metric, index) in orderedMetrics"
              :key="metric.label"
              :class="{ 'store-dashboard-primary-metric': index === 0 }"
              :text="metric.value"
              :description="metric.label"
            >
              <template #icon><WorkspaceIcon :name="metric.icon" /></template>
              <span v-if="index === 0" class="store-dashboard-spark" aria-hidden="true">
                <span
                  v-for="(height, bar) in sparkBars"
                  :key="bar"
                  :style="{ height: height + '%' }"
                ></span>
              </span>
            </MetricBlock>
          </div>
          <div class="store-dashboard-panels">
            <AnalyticsChartBlock
              :text="showOrders ? 'Orders over time' : 'Sessions over time'"
              :description="periodLabel"
              :data-rows="chartRows"
              :chart-kind="chartKind"
              shaded
            />
            <section
              class="analytics-panel store-dashboard-report"
              aria-label="Channel performance"
            >
              <div class="store-dashboard-report-header">
                <h3>Channel performance</h3>
                <label class="store-dashboard-search" :for="queryId">
                  <WorkspaceIcon name="search" />
                  <span class="sr-only">Search channels</span>
                  <input
                    :id="queryId"
                    v-model="query"
                    type="search"
                    placeholder="Search channels"
                  />
                </label>
              </div>
              <DataTableBlock
                v-if="channels.length"
                :key="view"
                text="Channels"
                :data-rows="tableRows"
                compact
              />
              <p v-else class="store-dashboard-empty" role="status">
                No channels match your search.
              </p>
            </section>
          </div>
        </template>
        <p v-else class="analytics-panel" role="status">
          No analytics data. Add dated rows in Properties.
        </p>
      </div>
    </div>
  </section>
</template>
