import type { DashboardPeriod, DashboardView } from '../types.ts'

export interface DashboardTotals {
  sessions: number
  orders: number
}

interface DashboardRecord extends DashboardTotals {
  date: string
  channel: string
}

interface DashboardRange {
  start: number
  end: number
}

export interface DashboardReport {
  range: DashboardRange | undefined
  totals: DashboardTotals
  previousTotals?: DashboardTotals
  channels: [string, DashboardTotals][]
  daily: [string, DashboardTotals][]
  conversionTrend: { date: string; value: number }[]
  metric: 'orders' | 'sessions'
}

type RecordDateStyle = 'shortMonth' | 'longMonth' | 'dayFirst' | 'monthFirst' | 'iso'

type RecordFormat =
  | 'usdCents'
  | 'date'
  | { kind: 'currency'; currency: string; units: 'minor' | 'major' }
  | { kind: 'date'; style: RecordDateStyle }

interface ChartFormatters {
  formatValue(this: void, value: number): string
  formatAxisValue(this: void, value: number): string
}

interface ChartOptions extends ChartFormatters {
  rows: { label: string; value: number }[]
  chartKind: 'line' | 'bar' | 'donut'
  title: string
  accent: string
  ink: string
  colors: readonly string[]
  shaded: boolean
}

export interface TableDateFilter {
  column: string
  from: string
  through: string
  statuses: string
  timeZone?: string
}

export interface ReportingSupport {
  calendarDate(this: void, timeZone?: string, now?: Date): string
  tableDateColumnIndex(this: void, headers: string[], column: string): number
  tableDateCutoff(this: void, today: string, mode: string): string
  tableDateRangeError(this: void, from: string, through: string): string
  tableSearchColumnIndexes(this: void, headers: string[], columns: string): number[]
  tableDatePredicate(
    this: void,
    headers: string[],
    filter?: TableDateFilter,
  ): (row: string[]) => boolean
  conversion(this: void, sessions: number, orders: number): number | undefined
  formatDashboardComparison(
    this: void,
    totals: DashboardTotals,
    previous: DashboardTotals | undefined,
    metric: 'sessions' | 'orders' | 'conversion',
  ): { text: string; tone: string } | undefined
  formatDashboardTarget(
    this: void,
    target: string,
    actual: string,
    metric: 'manual' | 'orders' | 'sessions' | 'conversion',
    totals?: DashboardTotals,
  ):
    | {
        value: number
        percentage: string
        actual: string
        target: string
        remaining: string
      }
    | undefined
  formatDashboardRange(
    this: void,
    range: DashboardRange | undefined,
    formatter: Intl.DateTimeFormat,
  ): string
  getDashboardReport(
    this: void,
    rows: readonly DashboardRecord[],
    period: DashboardPeriod,
    view: DashboardView,
  ): DashboardReport
  readDashboardRecords(this: void, value: unknown): DashboardRecord[]
  formatRecordValue(
    this: void,
    value: string | number | boolean | null | undefined,
    format?: RecordFormat,
  ): string
  dashboardThemes: Readonly<Record<string, { background: string; chartColors?: readonly string[] }>>
  chartValueFormatters(
    this: void,
    currency: string | undefined,
    showPercent: boolean,
  ): ChartFormatters
  createAnalyticsChartOptions(this: void, options: ChartOptions): object
  defaultChartColors: readonly string[]
}
