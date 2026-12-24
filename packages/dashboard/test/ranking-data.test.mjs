import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseRankingRows } from '@ui-builder/dashboard/analyticsData'

test('rankings use only positive, finite sample values and preserve authored order', () => {
  const source = [
    'Canvas tote | 18',
    'Unavailable | 0',
    'Travel bottle | 12',
    'No | -1',
    'Invalid | Infinity',
  ].join('\n')

  const rows = parseRankingRows(source)

  assert.deepEqual(rows, [
    { label: 'Canvas tote', value: 18 },
    { label: 'Travel bottle', value: 12 },
  ])
})
