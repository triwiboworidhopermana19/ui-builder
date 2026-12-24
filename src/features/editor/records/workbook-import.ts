import type { CellValue, Sheet } from 'read-excel-file/browser'
import { isDashboardHeader, readPastedDashboardRows } from '@ui-builder/dashboard/dashboardData'
import { isChartHeader, readChartPoint } from '@ui-builder/dashboard/analyticsData'

export type WorkbookImportKind = 'analytics' | 'table' | 'chart'
export type NormalizedWorkbookSheet = Omit<Sheet, 'data'> & { data: string[][] }

const maxWorkbookRows = 10_000
const maxWorkbookColumns = 256
const maxWorkbookCells = 500_000
export const maxWorkbookFileBytes = 20 * 1024 * 1024

export function workbookFileSizeError(size: number): string | undefined {
  if (!Number.isSafeInteger(size) || size < 0) {
    return 'This workbook has an invalid file size.'
  }
  if (size > maxWorkbookFileBytes) {
    return 'Choose an Excel workbook that is 20 MiB or smaller.'
  }
}

function cellText(cell: CellValue | null | undefined, row: number, column: number): string {
  if (cell == null) {
    return ''
  }
  if (typeof cell === 'string' || typeof cell === 'boolean') {
    return String(cell)
  }
  if (typeof cell === 'number') {
    if (!Number.isFinite(cell)) {
      throw new Error(`Cell ${row}, ${column} contains an invalid number.`)
    }

    return String(cell)
  }
  if (!(cell instanceof Date)) {
    throw new Error(`Cell ${row}, ${column} has an unsupported value type.`)
  }
  if (!Number.isFinite(cell.getTime())) {
    throw new Error(`Cell ${row}, ${column} contains an invalid date.`)
  }

  const timestamp = cell.toISOString()

  return timestamp.endsWith('T00:00:00.000Z') ? timestamp.slice(0, 10) : timestamp
}

function normalizeWorkbookSheet(sheet: Sheet): NormalizedWorkbookSheet {
  if (!sheet || !Array.isArray(sheet.data)) {
    throw new Error('The selected worksheet has invalid row data.')
  }
  if (sheet.data.length > maxWorkbookRows) {
    throw new Error(
      `The selected worksheet exceeds the ${maxWorkbookRows.toLocaleString()} row limit.`,
    )
  }

  let width = 0

  for (const row of sheet.data) {
    if (!Array.isArray(row)) {
      throw new Error('The selected worksheet contains an invalid row.')
    }

    width = Math.max(width, row.length)
  }

  if (width > maxWorkbookColumns) {
    throw new Error(`The selected worksheet exceeds the ${maxWorkbookColumns} column limit.`)
  }
  if (sheet.data.length * width > maxWorkbookCells) {
    throw new Error(
      `The selected worksheet exceeds the ${maxWorkbookCells.toLocaleString()} cell limit.`,
    )
  }

  const data = sheet.data.map((row, rowIndex) =>
    Array.from(row, (cell, columnIndex) => cellText(cell, rowIndex + 1, columnIndex + 1)),
  )

  return { ...sheet, data }
}

export function normalizeWorkbook(sheets: Sheet[]): NormalizedWorkbookSheet[] {
  return sheets.map(normalizeWorkbookSheet)
}

export function workbookRows(sheet: NormalizedWorkbookSheet, firstRow = 1): string[][] {
  const rows = sheet.data.slice(firstRow - 1)
  let firstColumn = Infinity
  let lastColumn = -1

  for (const row of rows) {
    for (const [index, value] of row.entries()) {
      if (!value.trim()) {
        continue
      }

      firstColumn = Math.min(firstColumn, index)
      lastColumn = Math.max(lastColumn, index)
    }
  }

  if (lastColumn < firstColumn) {
    return []
  }

  return rows.map((row) =>
    Array.from(
      { length: lastColumn - firstColumn + 1 },
      (_, index) => row[firstColumn + index] ?? '',
    ),
  )
}

function populatedCells(row: string[]) {
  let start = 0
  let end = row.length

  while (start < end && !row[start].trim()) {
    start++
  }

  while (end > start && !row[end - 1].trim()) {
    end--
  }

  return row.slice(start, end)
}

export function findWorkbookStart(
  sheet: NormalizedWorkbookSheet,
  kind: WorkbookImportKind,
): number {
  const rows = sheet.data.map(populatedCells)
  if (kind === 'chart') {
    const header = rows.findIndex(isChartHeader)

    if (header >= 0) {
      return header + 1
    }

    const firstPoint = rows.findIndex((row) => readChartPoint(row) !== undefined)

    if (firstPoint >= 0) {
      return firstPoint + 1
    }
  }
  if (kind === 'analytics') {
    const header = rows.findIndex(isDashboardHeader)

    if (header >= 0) {
      return header + 1
    }

    const firstRecord = rows.findIndex(
      (row) => row.length === 4 && 'records' in readPastedDashboardRows([row]),
    )

    if (firstRecord >= 0) {
      return firstRecord + 1
    }
  }

  const firstWide = rows.findIndex((row) => row.filter((cell) => cell.trim()).length > 1)

  if (firstWide >= 0) {
    return firstWide + 1
  }

  return Math.max(1, rows.findIndex((row) => row.length > 0) + 1)
}
