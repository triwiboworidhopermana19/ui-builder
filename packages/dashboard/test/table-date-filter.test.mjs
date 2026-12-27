import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calendarDate,
  nextWeekDate,
  tableDateCutoff,
  tableDateOptions,
  tableDatePredicate,
  tableDateRangeError,
  tableSearchColumnIndexes,
} from '@ui-builder/dashboard/analyticsData'

test('the initial renewal cutoff follows the Jakarta calendar across months and years', () => {
  const now = new Date('2026-12-27T18:00:00Z')
  const today = calendarDate('Asia/Jakarta', now)

  assert.equal(calendarDate('UTC', now), '2026-12-27')
  assert.equal(today, '2026-12-28')
  assert.equal(nextWeekDate(today), '2027-01-04')
})

test('renewal filtering includes both cutoff days and can be cleared', () => {
  const headers = ['Renter', 'Renew by', 'Status']
  const filter = {
    column: 'Renew by',
    from: '2026-12-28',
    through: '2027-01-04',
    statuses: 'Confirmed, Active',
  }
  const rows = [
    ['Already due', '2026-12-27', 'Active'],
    ['Due today', '2026-12-28', 'Confirmed'],
    ['Due on the cutoff', '2027-01-04', 'Active'],
    ['After the cutoff', '2027-01-05', 'Confirmed'],
    ['Pending', '2027-01-03', 'Pending'],
    ['Undated', '—', 'Active'],
  ]

  assert.deepEqual(rows.filter(tableDatePredicate(headers, filter)), rows.slice(1, 3))
  assert.deepEqual(rows.filter(tableDatePredicate(headers, { ...filter, through: '' })), rows)
})

test('weekly presets have inclusive cutoffs and keep the generic picker available', () => {
  const today = '2026-12-28'

  assert.deepEqual(
    tableDateOptions(true).map(({ label }) => label),
    ['Any date', 'Next 1 week', 'Next 2 weeks', 'Next 3 weeks'],
  )
  assert.deepEqual(
    tableDateOptions().map(({ label }) => label),
    ['Any date', 'Next 7 days', 'Custom date'],
  )
  assert.deepEqual(
    tableDateOptions(true).map(({ value }) => tableDateCutoff(today, value)),
    ['', '2027-01-04', '2027-01-11', '2027-01-18'],
  )
})

test('configured table search columns match only named headers', () => {
  const headers = ['Renter', 'Kost', 'Start date', 'Total', 'Status']
  assert.deepEqual(tableSearchColumnIndexes(headers, 'renter, Kost'), [0, 1])
  assert.deepEqual(tableSearchColumnIndexes(headers, 'Missing'), [])
})

test('a custom range validates both boundaries', () => {
  assert.equal(tableDateRangeError('2026-12-28', '2027-01-04'), '')
  assert.equal(tableDateRangeError('2027-01-04', '2027-01-04'), '')
  assert.equal(
    tableDateRangeError('2027-01-05', '2027-01-04'),
    'End date must be on or after start date.',
  )
  assert.equal(tableDateRangeError('', '2027-01-04'), 'Enter a start date and an end date.')
  assert.equal(
    tableDateRangeError('2027-02-29', '2027-03-01'),
    'Enter a start date and an end date.',
  )
})

test('a custom range matches calendar dates and converts offset timestamps in the selected time zone', () => {
  const filter = {
    column: 'Booked',
    from: '2026-12-28',
    through: '2026-12-29',
    timeZone: 'Asia/Jakarta',
    statuses: '',
  }
  const matches = tableDatePredicate(['Name', 'Booked'], filter)

  assert.equal(matches(['Before start', '2026-12-27T16:59:59Z']), false)
  assert.equal(matches(['At start', '2026-12-27T17:00:00.000123Z']), true)
  assert.equal(matches(['Last calendar day', '2026-12-29']), true)
  assert.equal(matches(['At end in UTC+8', '2026-12-30T00:59:59+08:00']), true)
  assert.equal(matches(['After end in UTC+8', '2026-12-30T01:00:00+08:00']), false)
  assert.equal(matches(['Ambiguous local timestamp', '2026-12-29T08:00:00']), false)
})
