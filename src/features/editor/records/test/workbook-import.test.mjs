import assert from 'node:assert/strict'
import test from 'node:test'
import {
  findWorkbookStart,
  maxWorkbookFileBytes,
  normalizeWorkbook,
  workbookFileSizeError,
  workbookRows,
} from '../workbook-import.ts'

test('workbook import validates decoded dimensions and cell types', () => {
  assert.equal(workbookFileSizeError(maxWorkbookFileBytes), undefined)
  assert.match(workbookFileSizeError(maxWorkbookFileBytes + 1), /20 MiB or smaller/)
  assert.match(workbookFileSizeError(-1), /invalid file size/)

  assert.throws(
    () => normalizeWorkbook([{ sheet: 'Invalid', data: [['Name', Number.POSITIVE_INFINITY]] }]),
    /Cell 1, 2 contains an invalid number/,
  )
  assert.throws(
    () => normalizeWorkbook([{ sheet: 'Invalid', data: [['Name', { formula: 'bad' }]] }]),
    /unsupported value type/,
  )

  assert.throws(
    () =>
      normalizeWorkbook([
        { sheet: 'Too many rows', data: Array.from({ length: 10_001 }, () => []) },
      ]),
    /row limit/,
  )
  assert.throws(
    () => normalizeWorkbook([{ sheet: 'Too wide', data: [Array(257).fill(null)] }]),
    /column limit/,
  )
  assert.throws(
    () =>
      normalizeWorkbook([
        {
          sheet: 'Too many cells',
          data: Array.from({ length: 2_001 }, () => Array(250).fill(null)),
        },
      ]),
    /cell limit/,
  )
})

test('workbook validation checks other worksheets at their original cell coordinates', () => {
  assert.throws(
    () =>
      normalizeWorkbook([
        {
          sheet: 'Chart Data',
          data: [
            ['Label', 'Value'],
            ['April', 4],
          ],
        },
        { sheet: 'Invalid date', data: [[], [], [null, new Date(Number.NaN)]] },
      ]),
    /Cell 3, 2 contains an invalid date/,
  )
})

test('workbook import reuses converted cells and crops from the chosen worksheet row', (context) => {
  const day = new Date('2026-02-16T00:00:00Z')
  const dayToISOString = context.mock.method(day, 'toISOString')

  const [sheet] = normalizeWorkbook([
    {
      sheet: 'Chart Data',
      data: [
        ['Report', null, null, null, 'Notes'],
        [],
        [null, ' Label ', ' Value '],
        [],
        [null, day, 4],
        [null, new Date('2026-02-16T11:30:00Z'), true],
      ],
    },
  ])

  assert.equal(sheet.sheet, 'Chart Data')
  assert.equal(findWorkbookStart(sheet, 'chart'), 3)
  assert.equal(findWorkbookStart(sheet, 'table'), 1)

  assert.deepEqual(workbookRows(sheet, 3), [
    [' Label ', ' Value '],
    ['', ''],
    ['2026-02-16', '4'],
    ['2026-02-16T11:30:00.000Z', 'true'],
  ])
  assert.deepEqual(workbookRows(sheet, 6), [['2026-02-16T11:30:00.000Z', 'true']])

  assert.equal(dayToISOString.mock.callCount(), 1)
})
