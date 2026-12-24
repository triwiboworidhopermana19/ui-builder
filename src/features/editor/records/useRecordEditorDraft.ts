import { computed, ref, type Ref } from 'vue'
import {
  isChartHeader,
  parseChartRows,
  parseSpreadsheetPaste,
  parseTableRows,
  readChartPoint,
  maxTableColumns,
  maxTableRows,
} from '@ui-builder/dashboard/analyticsData'
import { saveRecordDraft } from './record-editor-data'

export type RecordEditorKind = 'table' | 'chart' | 'list'
export type RecordEditorColumn = { id: number; label: string }
export type RecordEditorRecord = { id: number; cells: string[] }

type RecordEditorData = { headers: string[]; rows: string[][] }

export function useRecordEditorDraft(
  source: () => string,
  kind: () => RecordEditorKind,
): {
  data: Readonly<Ref<RecordEditorData>>
  columns: Ref<RecordEditorColumn[]>
  records: Ref<RecordEditorRecord[]>
  error: Ref<string>
  resetDraft: () => void
  ensureColumns: (total: number) => void
  appendRecord: () => void
  removeColumn: (index: number) => void
  pasteCells: (
    event: ClipboardEvent,
    startRow: number,
    startColumn: number,
    empty?: boolean,
  ) => void
  importRows: (rows: string[][]) => boolean
  saveDraft: () => ReturnType<typeof saveRecordDraft>
} {
  const data = computed(() => {
    if (kind() === 'chart') {
      return {
        headers: ['Label', 'Value'],
        rows: parseChartRows(source()).map(({ label, value }) => [label, String(value)]),
      }
    }
    if (kind() === 'list') {
      return {
        headers: ['Item'],
        rows: source()
          .split(/\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean)
          .map((item) => [item]),
      }
    }

    return parseTableRows(source())
  })

  const error = ref('')
  const columns = ref<RecordEditorColumn[]>([])
  const records = ref<RecordEditorRecord[]>([])
  let nextId = 0

  function resetDraft() {
    error.value = ''
    columns.value = data.value.headers.map((label) => ({ id: nextId++, label }))
    records.value = data.value.rows.map((cells) => ({ id: nextId++, cells: [...cells] }))
  }

  function ensureColumns(total: number) {
    const needed = total - columns.value.length

    if (needed <= 0) {
      return
    }

    for (let index = 0; index < needed; index++) {
      columns.value.push({ id: nextId++, label: '' })
    }

    for (const record of records.value) {
      for (let index = 0; index < needed; index++) {
        record.cells.push('')
      }
    }
  }

  function removeColumn(index: number) {
    columns.value.splice(index, 1)

    for (const record of records.value) {
      record.cells.splice(index, 1)
    }

    if (!columns.value.length) {
      records.value = []
    }
  }

  function appendRecord() {
    records.value.push({ id: nextId++, cells: columns.value.map(() => '') })
  }

  function writePastedCells(pasted: string[][], startRow: number, startColumn: number) {
    const newSize = startRow + pasted.length

    while (records.value.length < newSize) {
      appendRecord()
    }

    for (const [offset, row] of pasted.entries()) {
      const rowIndex = startRow + offset

      for (const [cellIndex, value] of row.entries()) {
        const columnIndex = startColumn + cellIndex

        if (rowIndex === -1) {
          columns.value[columnIndex].label = value.replace(/\s+/g, (spacing) =>
            spacing.includes('\n') ? ' ' : spacing,
          )
        } else {
          records.value[rowIndex].cells[columnIndex] = value
        }
      }
    }
  }

  function pasteCells(event: ClipboardEvent, startRow: number, startColumn: number, empty = false) {
    const text = event.clipboardData?.getData('text/plain') ?? ''

    if (!text || (!empty && !/[\t\r\n]/.test(text))) {
      return
    }

    let pasted = parseSpreadsheetPaste(text)

    if (kind() === 'chart' && pasted[0] && isChartHeader(pasted[0])) {
      pasted = pasted.slice(1)
    }

    event.preventDefault()

    if (!pasted.length) {
      return
    }

    const width = pasted.reduce((max, row) => Math.max(max, row.length), 0)
    if (kind() !== 'table' && startColumn + width > columns.value.length) {
      error.value =
        kind() === 'chart'
          ? 'Paste two columns starting in Label, or one column into the field you want to replace.'
          : 'Paste one column of list items.'

      return
    }

    error.value = ''
    ensureColumns(startColumn + width)
    writePastedCells(pasted, startRow, startColumn)
  }

  function importRows([headers, ...rows]: string[][]) {
    if (!headers) {
      return false
    }
    if (kind() === 'chart') {
      const points = (isChartHeader(headers) ? rows : [headers, ...rows]).filter((row) =>
        row.some((cell) => cell.trim()),
      )
      if (!points.length || points.some((row) => !readChartPoint(row))) {
        error.value = 'Choose a worksheet with two columns containing labels and numeric values.'

        return false
      }

      error.value = ''
      records.value = points.flatMap((cells) => {
        const point = readChartPoint(cells)

        return point ? [{ id: nextId++, cells: [point.label, String(point.value)] }] : []
      })

      return true
    }

    const populatedRows = rows.filter((row) => row.some((cell) => cell.trim()))
    if (kind() === 'table') {
      if (headers.length > maxTableColumns || populatedRows.length > maxTableRows) {
        error.value = `Choose a worksheet with at most ${maxTableColumns} columns and ${maxTableRows.toLocaleString()} records.`

        return false
      }
      if (populatedRows.some((row) => row.length !== headers.length)) {
        error.value = 'Each table record must have the same number of cells as the header row.'

        return false
      }
    }
    if (!headers.length) {
      error.value = 'Choose a worksheet with at least one column.'

      return false
    }

    columns.value = headers.map((label) => ({ id: nextId++, label }))
    records.value = populatedRows.map((cells) => ({ id: nextId++, cells }))
    error.value = ''

    return true
  }

  function saveDraft() {
    return saveRecordDraft(
      kind(),
      {
        headers: columns.value.map(({ label }) => label),
        rows: records.value.map(({ cells }) => cells),
      },
      data.value,
    )
  }

  return {
    data,
    columns,
    records,
    error,
    resetDraft,
    ensureColumns,
    appendRecord,
    removeColumn,
    pasteCells,
    importRows,
    saveDraft,
  }
}
