import { computed, ref, watch } from 'vue'
import {
  conversion,
  formatDashboardRange,
  getDashboardReport,
  readDashboardRows,
} from '@ui-builder/dashboard/dashboardData'
import type { DashboardPeriod, DashboardView } from '@ui-builder/dashboard/dashboardOptions'

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const number = new Intl.NumberFormat()
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 2 })

export function useDashboardReport(
  source: () => string,
  initialPeriod: () => DashboardPeriod = () => 'all',
) {
  const view = ref<DashboardView>('Overview')
  const period = ref(initialPeriod())
  watch(initialPeriod, (value) => {
    period.value = value
  })

  const rows = computed(() => readDashboardRows(source()))
  const report = computed(() => getDashboardReport(rows.value, period.value, view.value))
  const periodLabel = computed(() => formatDashboardRange(report.value.range, dateFormat))

  const metrics = computed(() => {
    const { sessions, orders } = report.value.totals
    const rate = conversion(sessions, orders)

    return {
      sessions: number.format(sessions),
      orders: number.format(orders),
      conversion: rate === undefined ? '—' : percent.format(rate / 100),
    }
  })

  const trend = computed(() => {
    const { daily, metric } = report.value

    return daily.map(([date, row]) => ({
      label: shortDate.format(Date.parse(date)),
      value: row[metric],
    }))
  })

  const conversionTrend = computed(() =>
    report.value.conversionTrend.map(({ date, value }) => ({
      label: shortDate.format(Date.parse(date)),
      value,
    })),
  )

  return { view, period, report, periodLabel, metrics, trend, conversionTrend }
}
