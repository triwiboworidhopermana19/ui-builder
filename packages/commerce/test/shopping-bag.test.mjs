import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isBagQuantity,
  parseAddProductJson,
  readBuyNowItem,
  readSavedBag,
  validateOrderItems,
} from '@ui-builder/commerce/shoppingBag'

test('bag quantities are integers from 1 through 99', () => {
  for (const invalid of [0, -1, 1.5, 100, '2', Infinity]) {
    assert.equal(isBagQuantity(invalid), false)
  }

  assert.equal(isBagQuantity(1), true)
  assert.equal(isBagQuantity(99), true)

  assert.deepEqual(readBuyNowItem('MUG-1', '2'), { sku: 'MUG-1', quantity: 2 })
  assert.equal(readBuyNowItem('MUG-1', '100'), undefined)
  assert.equal(readBuyNowItem('MUG/1', '2'), undefined)
})

test('saved bags recover valid rows, keep the first occurrence, and discard extra fields', () => {
  const mug = { sku: 'MUG-1', quantity: 2, name: 'Glazed mug', price: '$12.00' }
  const bowl = { sku: 'BOWL-1', quantity: 1, name: 'Bowl' }

  const savedItems = [
    null,
    { ...mug, quantity: '2' },
    { ...mug, untrusted: true },
    { ...mug, quantity: 99 },
    { ...bowl, price: {} },
    bowl,
  ]

  const items = readSavedBag(savedItems)

  assert.deepEqual(items, [mug, bowl])

  assert.deepEqual(readSavedBag({ items: [mug] }), [])
})

test('add-product JSON uses one unit and ignores extra fields', () => {
  const mug = { sku: 'MUG-1', name: 'Glazed mug', price: '$12.00' }

  const payload = JSON.stringify({ ...mug, quantity: 99, extra: true })

  const item = parseAddProductJson(payload)

  assert.deepEqual(item, { ...mug, quantity: 1 })

  for (const value of [undefined, '{', 'null', '[]', '{"sku":"MUG-1","name":1}']) {
    assert.equal(parseAddProductJson(value), undefined)
  }
})

test('order bags reject duplicates, unavailable products, and invalid quantities', () => {
  const items = [{ sku: 'MUG-1', quantity: 2 }]

  const inventory = { 'MUG-1': {}, 'BOWL-1': {} }

  assert.deepEqual(validateOrderItems(items, inventory), { success: true, items })

  for (const bag of [[], [...items, ...items], [{ sku: 'other', quantity: 1 }]]) {
    assert.equal(validateOrderItems(bag, inventory).success, false)
  }

  assert.deepEqual(validateOrderItems([{ sku: 'MUG-1', quantity: 100 }], inventory), {
    success: false,
    message: 'Enter a valid quantity for each product.',
  })
})
