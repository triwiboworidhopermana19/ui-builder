import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { readPageArrival } from '@ui-builder/core/pageArrival'

test('HTML query strings and Vue routes share the editor arrival filter and collection rules', async () => {
  const url = import.meta.resolve('@ui-builder/export-web-shared/assets/runtime/core.js')
  const source = await readFile(new URL(url), 'utf8')

  for (const [query, expected] of [
    [
      'filterTarget=catalog&filter=search&filterValue=tea?cup&collection=Audio',
      { filter: { target: 'catalog', key: 'search', value: 'tea?cup' } },
    ],
    [
      'filterTarget=catalog&filter=INVALID&filterValue=tea&collection=%20Audio%20',
      { collection: 'Audio' },
    ],
    ['collection=', { collection: '' }],
    [`collection=${'a'.repeat(129)}`, { collection: undefined }],
  ]) {
    assert.deepEqual(readPageArrival(new URLSearchParams(query)), expected)

    for (const location of [
      { hash: '', search: `?${query}` },
      { hash: `#/shop?${query}`, search: '?collection=ignored' },
    ]) {
      const createRuntime = runInNewContext(`(${source.trim()})`, {
        AbortController,
        URLSearchParams,
        location,
        matchMedia: () => ({ matches: false }),
      })

      const runtime = createRuntime()
      runtime.register('arrival', ({ arrival, collection }) => {
        if (expected.filter) {
          assert.deepEqual({ ...arrival }, expected.filter)
          assert.equal(collection, undefined)
        } else {
          assert.equal(arrival, undefined)
          assert.equal(collection, expected.collection)
        }
      })
      runtime(new EventTarget())()
    }
  }
})
