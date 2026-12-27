import * as v from 'valibot'

export { parseSpreadsheetPaste } from './spreadsheet-paste.ts'
export {
  calendarDate,
  nextWeekDate,
  tableDateColumnIndex,
  tableDateCutoff,
  tableDateOptions,
  tableDatePredicate,
  tableDateRangeError,
  type TableDateFilter,
} from './table-date-filter.ts'

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i

export function numericValue(text: string): number | undefined {
  if (!decimal.test(text)) {
    return
  }

  const value = Number(text)
  return Number.isFinite(value) ? value : undefined
}

function dataLines(text: string) {
  return text.split(/\r?\n/).filter((line) => line.trim())
}

export function readChartPoint(cells: string[]) {
  if (cells.length !== 2) {
    return
  }

  const [label, rawValue] = cells.map((cell) => cell.trim())
  const value = numericValue(rawValue ?? '')

  const result = v.safeParse(chartPointSchema, { label, value }, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export interface TableData {
  headers: string[]
  rows: string[][]
}

export function splitTableColumns(headers: string[], names: string) {
  const hidden = new Set(
    names
      .split(',')
      .map((name) => name.trim().toLowerCase())
      .filter(Boolean),
  )

  const list: number[] = []
  const details: number[] = []

  headers.forEach((header, column) => {
    const group = column > 0 && hidden.has(header.trim().toLowerCase()) ? details : list
    group.push(column)
  })

  return { list, details }
}

export function selectTableColumns(data: TableData, columns: number[]): TableData {
  if (columns.length === data.headers.length) {
    return data
  }

  return {
    headers: columns.map((column) => data.headers[column]),
    rows: data.rows.map((row) => columns.map((column) => row[column])),
  }
}

export function tableRecordDetail(
  headers: string[],
  row: string[],
  columns: ReturnType<typeof splitTableColumns>,
  wideSummaryField?: string,
) {
  const summary = columns.list.slice(1)
  const wideColumn = summary.find((index) => headers[index] === wideSummaryField)

  const fields = (indexes: number[], fullWidthColumn?: number) =>
    indexes
      .filter((column) => row[column]?.trim())
      .map((column) => ({
        label: headers[column],
        value: row[column],
        ...(column === fullWidthColumn ? { fullWidth: true } : {}),
      }))

  return {
    label: headers[0],
    title: row[0]?.trim() || 'Record details',
    summary: fields(summary, wideColumn),
    details: fields(columns.details),
  }
}

const tableSortDirections = ['ascending', 'descending'] as const

export function tableSortOptions(headers: string[]) {
  return headers.flatMap((header, column) =>
    tableSortDirections.map((direction) => ({
      column,
      direction,
      value: `${column}:${direction}`,
      label: `${header} · ${direction === 'ascending' ? 'Ascending' : 'Descending'}`,
    })),
  )
}

const tableStatusTones = new Map([
  ['to pack', 'amber'],
  ['pending', 'amber'],
  ['processing', 'amber'],
  ['ready to ship', 'blue'],
  ['shipped', 'green'],
  ['delivered', 'green'],
  ['completed', 'green'],
  ['canceled', 'red'],
  ['cancelled', 'red'],
  ['failed', 'red'],
])

export function tableStatusColumn(headers: string[]) {
  return headers.findIndex((header) => /^(order\s+)?status$/i.test(header.trim()))
}

export function tableStatusTone(value: string) {
  const status = tableStatusKey(value)

  return status ? (tableStatusTones.get(status) ?? 'neutral') : undefined
}

export function tableStatusKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function tableStatusOptions(rows: string[][], column: number) {
  if (column < 0) {
    return []
  }

  const statuses = new Map<string, string>()

  for (const row of rows) {
    const label = row[column].trim()
    const value = tableStatusKey(label)

    if (value && !statuses.has(value)) {
      statuses.set(value, label)
    }
  }

  if (!statuses.size) {
    return []
  }

  return [
    { value: '', label: 'All' },
    ...Array.from(statuses, ([value, label]) => ({ value, label })),
  ]
}

export const maxTableColumns = 256

export const maxTableRows = 10_000

const chartPointSchema = v.strictObject({
  label: v.pipe(v.string(), v.trim(), v.nonEmpty()),
  value: v.pipe(v.number(), v.finite()),
})

const tableDataSchema = v.pipe(
  v.strictObject({
    headers: v.pipe(v.array(v.string()), v.minLength(1), v.maxLength(maxTableColumns)),
    rows: v.pipe(v.array(v.array(v.string())), v.maxLength(maxTableRows)),
  }),
  v.check(({ headers, rows }) => rows.every((row) => row.length === headers.length)),
)

export function validateTableData(value: unknown): value is TableData {
  return v.safeParse(tableDataSchema, value, { abortEarly: true }).success
}

const tableDataPrefix = 'table-data:v1\n'

const tableJsonSchema = v.pipe(v.string(), v.parseJson(), tableDataSchema)

export function parseChartRows(text: string) {
  const rows = text.startsWith(tableDataPrefix)
    ? parseTableRows(text).rows
    : dataLines(text).map((line) => line.split('|'))

  return rows.flatMap((cells) => {
    const point = readChartPoint(cells)

    return point ? [point] : []
  })
}

export function parseRankingRows(text: string) {
  return parseChartRows(text)
    .filter(({ value }) => value > 0)
    .slice(0, 40)
}

export function isChartHeader(row: string[]) {
  return (
    row.length === 2 &&
    row[0]?.trim().toLowerCase() === 'label' &&
    row[1]?.trim().toLowerCase() === 'value'
  )
}

export function serializeTableRows(data: TableData): string {
  if (!validateTableData(data)) {
    throw new TypeError('Table data needs consistent rows and at least one column.')
  }

  return tableDataPrefix + JSON.stringify(data)
}

export function parseTableRows(text: string): TableData {
  if (text.startsWith(tableDataPrefix)) {
    const result = v.safeParse(tableJsonSchema, text.slice(tableDataPrefix.length), {
      abortEarly: true,
    })
    return result.success ? result.output : { headers: [], rows: [] }
  }

  const [header, ...lines] = dataLines(text)

  if (!header) {
    return { headers: [], rows: [] }
  }

  const separator = header.includes('\t') ? '\t' : '|'

  const split = (line: string) => line.split(separator).map((cell) => cell.trim())

  const headers = split(header).map((label, index) => label || `Column ${index + 1}`)
  const rows = lines.map((line) => {
    const cells = split(line)
    return headers.map((_, index) => cells[index] ?? '')
  })

  if (headers.length > maxTableColumns || rows.length > maxTableRows) {
    return { headers: [], rows: [] }
  }

  return { headers, rows }
}

export function tableSearchColumnIndexes(headers: string[], columns: string) {
  const keys = columns
    .toLowerCase()
    .split(',')
    .map((column) => column.trim())
  return headers.flatMap((header, index) =>
    keys.includes(header.trim().toLowerCase()) ? [index] : [],
  )
}
