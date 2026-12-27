import { createSelectField, selectOptions as basicChoices } from '@ui-builder/core/componentFields'

const recordColumnOptions = [
  { value: '1', label: 'One column' },
  { value: '2', label: 'Two columns' },
] as const

const dashboardChoices = {
  metricStatus: [
    { value: 'positive', label: 'Positive' },
    { value: 'negative', label: 'Negative' },
    { value: 'neutral', label: 'Neutral' },
  ],
  dashboardView: [
    { value: 'Overview', label: 'Overview' },
    { value: 'Traffic', label: 'Traffic' },
    { value: 'Orders', label: 'Orders' },
  ],
  dashboardMetric: [
    { value: 'manual', label: 'Manual' },
    { value: 'sessions', label: 'Sessions' },
    { value: 'orders', label: 'Orders' },
    { value: 'conversion', label: 'Conversion rate' },
  ],
  dashboardChart: [
    { value: 'manual', label: 'Manual' },
    { value: 'trend', label: 'Performance over time' },
    { value: 'conversion', label: 'Conversion over time' },
    { value: 'channels', label: 'Channel breakdown' },
  ],
  dashboardTable: [
    { value: 'manual', label: 'Manual' },
    { value: 'channels', label: 'Channel breakdown' },
  ],
  tableSummaryColumnCount: recordColumnOptions,
  tableDetailColumnCount: recordColumnOptions,
  chartKind: [
    { value: 'line', label: 'Line' },
    { value: 'bar', label: 'Bar' },
    { value: 'donut', label: 'Donut' },
  ],
} as const

type DashboardChoices = typeof dashboardChoices

declare module '@ui-builder/core/componentFields' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Register the Dashboard choice sets.
  interface FeatureSelectOptions extends DashboardChoices {}

  interface FeatureBlockProps {
    bareData?: boolean
    metricChange?: string
    metricComparison?: string
    metricCurrency?: string
    targetValue?: string
    targetActual?: string
    workspaceNotice?: string
    chartCurrency?: string
    rankingUnit?: string
    dataRows?: string
    tableStatusFilters?: boolean
    tableRowDetails?: boolean
    tableDetailColumns?: string
    tableWideSummaryField?: string
    dateFilterTimeZone?: string
    dateFilterStatuses?: string
    dateFilterLabel?: string
    dateFilterStartsNextWeek?: boolean
    dateFilterWeeklyPresets?: boolean
    tableSearchColumns?: string
  }
}

export const dashboardSelect = createSelectField({ ...basicChoices, ...dashboardChoices })
