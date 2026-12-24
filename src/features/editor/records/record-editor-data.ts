import {
  maxTableColumns,
  maxTableRows,
  type TableData,
  readChartPoint,
  serializeTableRows,
  validateTableData,
} from '@ui-builder/dashboard/analyticsData'
import { readDashboardRows, type DashboardRecord } from '@ui-builder/dashboard/dashboardData'

export type RecordDraft = { headers: string[]; rows: string[][] }

export type DashboardRecordDraft = Omit<DashboardRecord, 'sessions' | 'orders'> & {
  sessions: number | string
  orders: number | string
}

type SaveResult = { error: string } | { source: string; changed: boolean }

export function saveRecordDraft(
  kind: 'table' | 'chart' | 'list',
  draft: RecordDraft,
  original: TableData,
): SaveResult {
  const normalizedHeaders = draft.headers.map(
    (header, index) => header.trim() || `Column ${index + 1}`,
  )

  const rows = draft.rows

  if (
    normalizedHeaders.length === 0 ||
    normalizedHeaders.length > maxTableColumns ||
    rows.length > maxTableRows ||
    rows.some((row) => row.length !== normalizedHeaders.length)
  ) {
    return {
      error: `Table data needs at least one column, matching row widths, at most ${maxTableColumns} columns, and ${maxTableRows.toLocaleString()} records.`,
    }
  }

  if (kind === 'list') {
    const source = rows
      .map(([item]) => item?.trim())
      .filter(Boolean)
      .join('\n')

    return { source, changed: original.rows.map(([item]) => item).join('\n') !== source }
  }

  let normalizedRows = rows
  if (kind === 'chart') {
    normalizedRows = rows.flatMap((row) => {
      const point = readChartPoint(row)

      return point ? [[point.label, String(point.value)]] : []
    })
    if (normalizedRows.length !== rows.length) {
      return { error: 'Enter a label and a number for each row, or remove the incomplete row.' }
    }
  }

  const source = serializeTableRows({ headers: normalizedHeaders, rows: normalizedRows })
  const changed = !validateTableData(original) || serializeTableRows(original) !== source

  return { source, changed }
}

export function saveDashboardDraft(
  draft: DashboardRecordDraft[],
  original: ReturnType<typeof readDashboardRows>,
): SaveResult {
  const source = draft
    .map(({ date, channel, sessions, orders }) =>
      [date, channel.trim(), sessions, orders].join(' | '),
    )
    .join('\n')

  const records = readDashboardRows(source)
  if (records.length !== draft.length) {
    return {
      error:
        'Check that every record has a valid date, a channel name, and whole numbers for sessions and orders.',
    }
  }

  return { source, changed: JSON.stringify(records) !== JSON.stringify(original) }
}
