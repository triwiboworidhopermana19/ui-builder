import assert from 'node:assert/strict'
import test from 'node:test'
import {
  parseChartRows,
  parseSpreadsheetPaste,
  parseTableRows,
  serializeTableRows,
  validateTableData,
} from '@ui-builder/dashboard/analyticsData'
import {
  dashboardCountsFit,
  formatDashboardComparison,
  getDashboardReport,
  readDashboardRecord,
  readDashboardRows,
  readPastedDashboardRows,
} from '@ui-builder/dashboard/dashboardData'

test('report comparisons use the immediately preceding equal-length range', () => {
  const rows = readDashboardRows('2026-02-23 | Direct | 100 | 5\n2026-03-08 | Direct | 200 | 20')
  const report = getDashboardReport(rows, '7', 'Overview')
  assert.deepEqual(report.previousTotals, { sessions: 100, orders: 5 })
  assert.deepEqual(formatDashboardComparison(report.totals, report.previousTotals, 'orders'), {
    text: '+300% vs previous period',
    tone: 'positive',
  })
  assert.deepEqual(formatDashboardComparison(report.totals, report.previousTotals, 'conversion'), {
    text: '+5 pp vs previous period',
    tone: 'positive',
  })
  assert.equal(getDashboardReport(rows, '14', 'Overview').previousTotals, undefined)
  assert.equal(
    formatDashboardComparison(report.totals, { sessions: 100, orders: 0 }, 'orders'),
    undefined,
  )
})

test('spreadsheet paste preserves quoted tabs, multiline cells, and doubled quotes', () => {
  const text =
    'Name\tNotes\r\n' + '"Tea\tSet"\t"First\r\nSecond ""line"""\r' + 'Plain"quote\t spaced '

  const rows = parseSpreadsheetPaste(text)

  assert.deepEqual(rows, [
    ['Name', 'Notes'],
    ['Tea\tSet', 'First\nSecond "line"'],
    ['Plain"quote', ' spaced '],
  ])
})

test('spreadsheet paste keeps explicit empty cells and rows', () => {
  const text = '\tA\t\r\n\r\nB\t'

  const rows = parseSpreadsheetPaste(text)

  assert.deepEqual(rows, [['', 'A', ''], [''], ['B', '']])
  assert.deepEqual(parseSpreadsheetPaste(''), [])
  assert.deepEqual(parseSpreadsheetPaste('""\n'), [['']])
})

test('spreadsheet paste preserves text from incomplete or partially quoted cells', () => {
  const rows = parseSpreadsheetPaste('"A" suffix\t"first\r\nsecond')

  assert.deepEqual(rows, [['A suffix', 'first\nsecond']])
})

test('canonical table records require a nonempty width and matching rows', () => {
  const empty = { headers: [], rows: [] }
  const mismatched = { headers: ['Name'], rows: [['A', 'extra']] }
  const valid = { headers: ['Name'], rows: [['A']] }

  assert.throws(() => serializeTableRows(empty), /consistent rows/)
  assert.throws(() => serializeTableRows(mismatched), /consistent rows/)

  assert.equal(validateTableData({ ...valid, version: 1 }), false)
  assert.equal(validateTableData(valid), true)
})

test('table parsing accepts pasted rows and returns an empty table for invalid saved data', () => {
  const mismatched = 'table-data:v1\n{"headers":["Name"],"rows":[["A","extra"]]}'
  const incomplete = 'table-data:v1\n{'
  const empty = { headers: [], rows: [] }

  assert.deepEqual(parseTableRows(mismatched), empty)
  assert.deepEqual(parseTableRows(incomplete), empty)

  const pasted = parseTableRows('Name\tValue\nA\t2')

  assert.deepEqual(pasted, {
    headers: ['Name', 'Value'],
    rows: [['A', '2']],
  })
})

test('chart parsing only returns finite labeled points', () => {
  const mixedPoints = parseChartRows('good | 2\nempty | NaN\n | 4\nwide | 5 | extra')

  assert.deepEqual(mixedPoints, [{ label: 'good', value: 2 }])

  const numericPoints = parseChartRows('Exponent | 1e2\nNegative | -.5')

  assert.deepEqual(numericPoints, [
    { label: 'Exponent', value: 100 },
    { label: 'Negative', value: -0.5 },
  ])
})

test('dashboard records reject impossible dates and trim channel names', () => {
  const record = { date: '2026-02-16', channel: 'Email', sessions: 1, orders: 0 }

  assert.equal(readDashboardRecord({ ...record, date: '2026-02-30' }), undefined)
  assert.deepEqual(readDashboardRecord({ ...record, channel: ' Email ' }), record)
})

test('pasted dashboard rows validate dates and whole counts', () => {
  const rows = [
    ['2026-02-16', 'Email', '10', '1'],
    ['2026-02-30', 'Email', '10', '1'],
    ['2026-02-17', 'Email', '1.5', '1'],
  ]

  const mixedRows = readPastedDashboardRows(rows)
  const fractionalRow = readPastedDashboardRows([rows[2]])
  const validRow = readPastedDashboardRows([rows[0]])

  assert.equal('error' in mixedRows, true)
  assert.equal('error' in fractionalRow, true)

  assert.deepEqual(validRow, {
    records: [{ date: '2026-02-16', channel: 'Email', sessions: 10, orders: 1 }],
  })
})

test('dashboard row totals stay within the safe integer range', () => {
  const maximum = Number.MAX_SAFE_INTEGER

  const pastedRows = [
    ['2026-02-16', 'Email', String(maximum), '0'],
    ['2026-02-16', 'Email', '1', '0'],
  ]

  const records = [
    { date: '2026-02-16', channel: 'Email', sessions: maximum, orders: 0 },
    { date: '2026-02-16', channel: 'Direct', sessions: 1, orders: 0 },
  ]

  const savedRows = `2026-02-16 | Email | ${maximum} | 0\n2026-02-17 | Email | 1 | 0`

  assert.equal('error' in readPastedDashboardRows(pastedRows), true)
  assert.equal(dashboardCountsFit(records), false)
  assert.equal(readDashboardRows(savedRows).length, 1)
})
