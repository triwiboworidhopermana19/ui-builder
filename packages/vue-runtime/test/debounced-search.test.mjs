import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effectScope, ref, shallowRef } from 'vue'
import { useDebouncedSearch } from '../src/use-debounced-search.ts'

test('debounced search commits only the latest draft and cancels work on a target change', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })

  const catalog = ref('mug')
  const orders = ref('paid')
  const target = shallowRef()
  target.value = catalog

  const scope = effectScope()
  t.after(() => scope.stop())

  const { draft, commit } = scope.run(() => useDebouncedSearch(target, () => 250))

  assert.equal(draft.value, 'mug')

  draft.value = 'tea'
  t.mock.timers.tick(200)
  draft.value = 'teapot'
  t.mock.timers.tick(249)

  assert.equal(catalog.value, 'mug')

  t.mock.timers.tick(1)

  assert.equal(catalog.value, 'teapot')

  draft.value = 'bowl'
  target.value = orders
  t.mock.timers.tick(250)

  assert.equal(draft.value, 'paid')
  assert.equal(catalog.value, 'teapot')

  draft.value = 'shipped'
  commit()

  assert.equal(orders.value, 'shipped')

  draft.value = ''

  assert.equal(orders.value, '')

  draft.value = 'pending'
  scope.stop()
  t.mock.timers.tick(250)

  assert.equal(orders.value, '')
})
