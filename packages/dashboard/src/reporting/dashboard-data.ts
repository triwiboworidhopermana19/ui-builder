import * as v from 'valibot'
import type { DashboardPeriod, DashboardView } from './dashboard-options.ts'

const channels = ['Organic search', 'Direct', 'Email', 'Social', 'Referral']

const weeklySamples = [
  ['2026-02-16', 1260, 810, 500, 360, 170],
  ['2026-02-23', 1580, 960, 610, 370, 180],
  ['2026-03-02', 1490, 910, 570, 350, 180],
  ['2026-03-09', 1940, 1190, 750, 490, 230],
  ['2026-03-16', 1770, 1120, 705, 480, 225],
  ['2026-03-23', 2200, 1430, 845, 670, 335],
] as const

export const sampleDashboardData = weeklySamples
  .flatMap(([date, ...sessions]) =>
    sessions.map((count, index) => {
      const orders = Math.round(count * [0.038, 0.039, 0.055, 0.026, 0.029][index])
      return [date, channels[index], count, orders].join(' | ')
    }),
  )
  .join('\n')

export interface DashboardRecord {
  date: string
  channel: string
  sessions: number
  orders: number
}

const dashboardDateSchema = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/),
  v.check((date) => {
    const timestamp = Date.parse(date)

    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date
  }),
)

const dashboardRowSchema = v.strictObject({
  date: dashboardDateSchema,
  channel: v.pipe(v.string(), v.trim(), v.nonEmpty()),
  sessions: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  orders: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
})

export function readDashboardRecord(value: unknown): DashboardRecord | undefined {
  const result = v.safeParse(dashboardRowSchema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

const wholeCountPattern = /^\d+$/

function readDashboardCount(value: unknown): number {
  if (typeof value === 'number') {
    return value
  }

  return typeof value === 'string' && wholeCountPattern.test(value) ? Number(value) : Number.NaN
}

export function dashboardCountsFit(records: Array<{ sessions: unknown; orders: unknown }>) {
  let sessions = 0
  let orders = 0

  for (const record of records) {
    const recordSessions = readDashboardCount(record.sessions)
    const recordOrders = readDashboardCount(record.orders)

    if (!Number.isSafeInteger(recordSessions) || !Number.isSafeInteger(recordOrders)) {
      return false
    }

    sessions += recordSessions
    orders += recordOrders

    if (!Number.isSafeInteger(sessions) || !Number.isSafeInteger(orders)) {
      return false
    }
  }

  return true
}

function collectDashboardRecords(values: Iterable<unknown>) {
  const records: DashboardRecord[] = []

  let totalSessions = 0
  let totalOrders = 0

  for (const value of values) {
    const record = readDashboardRecord(value)

    if (!record) {
      continue
    }

    if (
      !Number.isSafeInteger(totalSessions + record.sessions) ||
      !Number.isSafeInteger(totalOrders + record.orders)
    ) {
      continue
    }

    totalSessions += record.sessions
    totalOrders += record.orders

    records.push(record)
  }

  return records
}

export function readDashboardRecords(value: unknown) {
  return Array.isArray(value) ? collectDashboardRecords(value) : []
}

function dashboardRecordFromLine(line: string) {
  const [date, channel, sessions, orders, extra] = line.split('|').map((part) => part.trim())

  if (extra !== undefined) {
    return
  }

  return {
    date,
    channel,
    sessions: readDashboardCount(sessions),
    orders: readDashboardCount(orders),
  }
}

export function readDashboardRows(source: string) {
  return collectDashboardRecords(source.split(/\r?\n/).map(dashboardRecordFromLine))
}

export function summarizeDashboard(rows: readonly DashboardRecord[], groupBy: 'date' | 'channel') {
  const totals = new Map<string, { sessions: number; orders: number }>()

  for (const row of rows) {
    const key = row[groupBy]
    const total = totals.get(key) ?? { sessions: 0, orders: 0 }

    if (
      !Number.isSafeInteger(total.sessions + row.sessions) ||
      !Number.isSafeInteger(total.orders + row.orders)
    ) {
      continue
    }

    total.sessions += row.sessions
    total.orders += row.orders
    totals.set(key, total)
  }

  return totals
}

export function conversion(sessions: number, orders: number) {
  return sessions ? (orders / sessions) * 100 : undefined
}

type TargetMetric = 'manual' | 'orders' | 'sessions' | 'conversion'

const targetNumber = /^\d{1,15}(?:\.\d{1,2})?$/
const targetAmount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
const targetPercentage = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 1,
})

function readTargetNumber(text: string) {
  const value = text.trim()

  return targetNumber.test(value) ? Number(value) : 0
}

export function formatDashboardTarget(
  targetValue: string,
  manualActual: string,
  metric: TargetMetric,
  totals?: { orders: number; sessions: number },
) {
  const target = readTargetNumber(targetValue)
  if (!target) {
    return
  }

  let actual = readTargetNumber(manualActual)
  if (totals && metric !== 'manual') {
    actual =
      metric === 'conversion' ? (conversion(totals.sessions, totals.orders) ?? 0) : totals[metric]
  }

  const value = Math.min(actual / target, 1)
  const suffix = metric === 'conversion' ? '%' : ''
  const format = (amount: number) => targetAmount.format(amount) + suffix

  return {
    value,
    percentage: targetPercentage.format(value),
    actual: format(actual),
    target: format(target),
    remaining: format(Math.max(target - actual, 0)),
  }
}

const millisecondsPerDay = 86_400_000

function dashboardRange(rows: readonly DashboardRecord[], period: DashboardPeriod) {
  if (!rows.length) {
    return
  }

  let first = rows[0].date
  let last = first

  for (const { date } of rows) {
    if (date < first) {
      first = date
    }
    if (date > last) {
      last = date
    }
  }

  const end = Date.parse(last)
  const start =
    period === 'all' ? Date.parse(first) : end - (Number(period) - 1) * millisecondsPerDay

  return { start, end }
}

export function formatDashboardRange(
  range: ReturnType<typeof dashboardRange>,
  formatter: Intl.DateTimeFormat,
) {
  if (!range) {
    return 'No reporting dates'
  }

  const { start, end } = range

  return start === end ? formatter.format(end) : formatter.formatRange(start, end)
}

export function getDashboardReport(
  rows: readonly DashboardRecord[],
  period: DashboardPeriod,
  view: DashboardView,
) {
  const range = dashboardRange(rows, period)

  const selectedRows =
    range && period !== 'all' ? rows.filter(({ date }) => Date.parse(date) >= range.start) : rows

  const metric: 'orders' | 'sessions' = view === 'Orders' ? 'orders' : 'sessions'

  const totals = countTotals(selectedRows)
  const previousTotals = range && period !== 'all' ? previousPeriodTotals(rows, range) : undefined

  const channels = [...summarizeDashboard(selectedRows, 'channel')].sort(
    ([, left], [, right]) => right[metric] - left[metric],
  )

  const daily = [...summarizeDashboard(selectedRows, 'date')].sort(([left], [right]) =>
    left.localeCompare(right),
  )

  const conversionTrend = daily.flatMap(([date, { sessions, orders }]) => {
    const value = conversion(sessions, orders)

    return value === undefined ? [] : [{ date, value }]
  })

  return { range, totals, previousTotals, channels, daily, conversionTrend, metric }
}

function countTotals(rows: readonly DashboardRecord[]) {
  const totals = { sessions: 0, orders: 0 }

  for (const row of rows) {
    totals.sessions += row.sessions
    totals.orders += row.orders
  }

  return totals
}

function previousPeriodTotals(
  rows: readonly DashboardRecord[],
  { start, end }: { start: number; end: number },
) {
  const length = end - start + millisecondsPerDay
  const previousStart = start - length

  if (!rows.some(({ date }) => Date.parse(date) <= previousStart)) {
    return
  }

  const previousRows = rows.filter(({ date }) => {
    const timestamp = Date.parse(date)
    return timestamp >= previousStart && timestamp < start
  })

  return previousRows.length ? countTotals(previousRows) : undefined
}

const signedChange = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

export function formatDashboardComparison(
  totals: { sessions: number; orders: number },
  previous: { sessions: number; orders: number } | undefined,
  metric: 'sessions' | 'orders' | 'conversion',
) {
  if (!previous) {
    return
  }

  const currentValue =
    metric === 'conversion' ? conversion(totals.sessions, totals.orders) : totals[metric]
  const previousValue =
    metric === 'conversion' ? conversion(previous.sessions, previous.orders) : previous[metric]
  if (
    currentValue === undefined ||
    previousValue === undefined ||
    (metric !== 'conversion' && previousValue === 0)
  ) {
    return
  }

  const difference = currentValue - previousValue
  const delta = metric === 'conversion' ? difference : (difference / previousValue) * 100
  const precision = metric === 'conversion' ? 100 : 10
  const rounded = Math.round(delta * precision) / precision
  const unit = metric === 'conversion' ? ' pp' : '%'
  return {
    text: `${signedChange.format(rounded)}${unit} vs previous period`,
    tone: rounded === 0 ? 'neutral' : rounded > 0 ? 'positive' : 'negative',
  }
}

const spreadsheetColumns = ['date', 'channel', 'sessions', 'orders']

const dashboardChannelDelimiter = /[|\n\r]/

export function isDashboardHeader(row: string[]) {
  return (
    row.length === spreadsheetColumns.length &&
    spreadsheetColumns.every((name, index) => row[index].trim().toLowerCase() === name)
  )
}

const dateParts = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  timeZone: 'UTC',
}).formatToParts(new Date('2026-08-23T00:00:00Z'))
const monthFirst =
  dateParts.findIndex(({ type }) => type === 'month') <
  dateParts.findIndex(({ type }) => type === 'day')

const countSeparator = new Intl.NumberFormat()
  .formatToParts(1000)
  .find(({ type }) => type === 'group')?.value

function spreadsheetDate(value: string): string {
  const yearFirst = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(value)

  if (yearFirst) {
    const [, year, month, day] = yearFirst
    return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
  }

  const yearLast = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(value)

  if (yearLast) {
    const [, first, second, year] = yearLast
    const useMonthFirst = Number(second) > 12 || (Number(first) <= 12 && monthFirst)
    const [month, day] = useMonthFirst ? [first, second] : [second, first]

    return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
  }

  const serial = Number(value)

  if (/^\d+$/.test(value) && serial > 0 && serial <= 2958465 && serial !== 60) {
    // Excel's 1900 date system includes the fictitious leap day at serial 60.
    const origin = Date.UTC(1899, 11, serial < 60 ? 31 : 30)

    return new Date(origin + serial * millisecondsPerDay).toISOString().slice(0, 10)
  }

  return value
}

function spreadsheetCount(value: string): string {
  if (!countSeparator || !value.includes(countSeparator)) {
    return value
  }

  const [first, ...groups] = value.split(countSeparator)

  return /^\d{1,3}$/.test(first) && groups.every((group) => /^\d{3}$/.test(group))
    ? [first, ...groups].join('')
    : value
}

export function readPastedDashboardRows(
  cells: string[][],
): { records: DashboardRecord[] } | { error: string } {
  const rows = cells.map((row) => row.map((cell) => cell.trim())).filter((row) => row.some(Boolean))

  if (rows[0] && isDashboardHeader(rows[0])) {
    rows.shift()
  }

  if (!rows.length) {
    return { error: 'Copy at least one analytics record from Excel.' }
  }

  const records: DashboardRecord[] = []

  for (const [index, row] of rows.entries()) {
    const [date, channel, sessions, orders] = row

    if (row.length !== 4) {
      return {
        error: `Record ${index + 1} needs four columns: Date, Channel, Sessions, and Orders.`,
      }
    }

    const record = dashboardChannelDelimiter.test(channel)
      ? undefined
      : readDashboardRecord({
          date: spreadsheetDate(date),
          channel,
          sessions: readDashboardCount(spreadsheetCount(sessions)),
          orders: readDashboardCount(spreadsheetCount(orders)),
        })
    if (!record) {
      return { error: `Check the date, channel, or whole-number counts in record ${index + 1}.` }
    }

    records.push(record)
  }

  if (!dashboardCountsFit(records)) {
    return { error: 'The combined Sessions or Orders total exceeds the safe whole-number limit.' }
  }

  return { records }
}
