import { parseChartRows } from '@ui-builder/dashboard/analyticsData'
import type {} from '@ui-builder/dashboard/components'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import type { useDashboard } from '../dashboard-scope'

type ChartRows = ReturnType<typeof parseChartRows>
type DashboardScope = NonNullable<ReturnType<typeof useDashboard>>['value']

export function selectAnalyticsChartRows(
  dataRows: string,
  source: NonNullable<BlockProps['dashboardChart']>,
  dashboard: DashboardScope,
): ChartRows {
  if (!dashboard || source === 'manual') {
    return parseChartRows(dataRows)
  }

  if (source === 'trend') {
    return dashboard.trend.value
  }

  if (source === 'conversion') {
    return dashboard.conversionTrend.value
  }

  return dashboard.channels.value.map(([label, values]) => ({
    label,
    value: dashboard.view.value === 'Orders' ? values.orders : values.sessions,
  }))
}

export function selectAnalyticsChartSubtitle(
  description: string | undefined,
  source: NonNullable<BlockProps['dashboardChart']>,
  dashboard: DashboardScope,
) {
  if (!dashboard || source === 'manual') {
    return description
  }

  return [description, dashboard.periodLabel.value].filter(Boolean).join(' · ')
}
