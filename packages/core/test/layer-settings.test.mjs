import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCustomCss } from '@ui-builder/core/customCss'
import { readLayerStyle } from '@ui-builder/core/layerStyle'
import { readButtonAction } from '@ui-builder/core/pageActions'
import { readPageArrival, writePageArrival } from '@ui-builder/core/pageArrival'

test('responsive layer styles preserve resets and reject invalid settings', () => {
  assert.deepEqual(
    readLayerStyle({ base: { fill: '#abcdef' }, wide: { fill: null, margin: undefined } }),
    { base: { fill: '#abcdef' }, wide: { fill: null } },
  )
  assert.deepEqual(readLayerStyle({ base: { opacity: undefined } }), {})

  assert.deepEqual(readLayerStyle({ mobile: { rowGap: 0, textWrap: 'ellipsis' } }), {
    mobile: { rowGap: 0, textWrap: 'ellipsis' },
  })

  assert.equal(readLayerStyle({ mobile: { rowGap: -1 } }), undefined)
  assert.equal(readLayerStyle({ mobile: { textWrap: 'truncate(2)' } }), undefined)

  assert.equal(readLayerStyle({ base: [] }), undefined)
  assert.equal(readLayerStyle({ base: { width: { unit: '%', value: 101 } } }), undefined)
  assert.equal(readLayerStyle({ base: { gradient: { angle: 0, stops: [] } } }), undefined)

  assert.equal(
    readLayerStyle({ base: { customCss: 'background: url(https://example.com)' } }),
    undefined,
  )
})

test('custom CSS accepts nested functions and preserves case-sensitive custom properties', () => {
  assert.deepEqual(
    parseCustomCss('Width: CALC(100% - var(--Inset, 2px)); --Inset: 4px; content: "123(_)";'),
    {
      entries: [
        ['width', 'CALC(100% - var(--Inset, 2px))'],
        ['--Inset', '4px'],
        ['content', '"123(_)"'],
      ],
    },
  )
})

test('custom CSS reports the unsupported function inside an allowed function', () => {
  assert.deepEqual(parseCustomCss('background: var(--surface, paint(texture))'), {
    error: 'The paint() function is unavailable in layer CSS.',
  })
})

test('page URLs round-trip filters and fall back to the collection query parameter', () => {
  const query = new URLSearchParams({ collection: 'Ceramics', tab: 'details' })
  const filter = { target: ' product-list ', key: 'search', value: '  cups & mugs  ' }

  writePageArrival(query, { filter })

  assert.deepEqual(readPageArrival(query), { filter })
  assert.equal(query.get('tab'), 'details')
  assert.equal(query.has('collection'), false)

  query.set('filterValue', 'a'.repeat(257))
  query.set('collection', 'Ceramics')

  assert.deepEqual(readPageArrival(query), { collection: 'Ceramics' })

  writePageArrival(query)

  assert.equal(query.toString(), 'tab=details')
})

test('page actions prefer a valid filter and preserve collection shortcuts', () => {
  const action = { kind: 'page', target: ' shop ' }
  const filter = { target: ' products ', key: 'category', value: '' }

  assert.deepEqual(readButtonAction({ ...action, filter, collection: 5 }), {
    kind: 'page',
    target: 'shop',
    filter,
  })

  assert.deepEqual(readButtonAction({ ...action, collection: ' Mugs ' }), {
    kind: 'page',
    target: 'shop',
    collection: 'Mugs',
  })

  assert.equal(
    readButtonAction({ ...action, filter: { ...filter, key: 'Category' }, collection: 'Mugs' }),
    undefined,
  )
})
