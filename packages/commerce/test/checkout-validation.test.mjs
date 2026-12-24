import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deliveryFields, validateDelivery } from '@ui-builder/commerce/deliveryFields'
import { payOnDelivery } from '@ui-builder/commerce/orderPayment'
import {
  isOrderId,
  isOrderStatus,
  readOrderUpdate,
  validateOrderRequest,
} from '@ui-builder/commerce/orders'

const address = {
  name: 'Taylor Green',
  email: 'taylor@example.com',
  address: '25 Oak Lane',
  city: 'Portland',
  postalCode: '97201',
}

test('checkout validation trims delivery fields and only returns form data', () => {
  const padded = Object.fromEntries(
    Object.entries(address).map(([key, value]) => [key, ` ${value} `]),
  )

  const result = validateDelivery({ ...padded, price: 'ignored' })

  assert.deepEqual(result, {
    success: true,
    delivery: address,
  })
})

test('checkout validation rejects missing delivery details and enforces form limits', () => {
  for (const { key, max } of deliveryFields) {
    const blank = validateDelivery({ ...address, [key]: ' ' })
    const oversized = validateDelivery({ ...address, [key]: 'x'.repeat(max + 1) })

    assert.equal(blank.success, false)
    assert.equal(blank.field, key)
    assert.equal(oversized.field, key)
  }

  assert.equal(validateDelivery(null).field, 'email')
})

test('checkout email accepts subdomains and requires text on both sides of the domain dot', () => {
  const email = 'taylor+shop@orders.example.com'
  assert.deepEqual(validateDelivery({ ...address, email }), {
    success: true,
    delivery: { ...address, email },
  })

  for (const email of ['taylor@example', 'taylor@.com', 'taylor@example.']) {
    assert.deepEqual(validateDelivery({ ...address, email }), {
      success: false,
      field: 'email',
      message: 'Enter a valid email address.',
    })
  }
})

test('order requests normalize the payload used for retries and ignore client prices', () => {
  const key = '70172605-319b-4212-bd4a-df0f64190d46'

  const inventory = { bowl: {}, mug: {} }

  const order = {
    key,
    items: [
      { sku: 'mug', quantity: 2, price: 1 },
      { sku: 'bowl', quantity: 1 },
    ],
    delivery: { ...address, name: ` ${address.name} ` },
    total: 1,
  }

  const result = validateOrderRequest(order, inventory)

  assert.deepEqual(result, {
    success: true,
    order: {
      key,
      items: [
        { sku: 'bowl', quantity: 1 },
        { sku: 'mug', quantity: 2 },
      ],
      delivery: address,
      payment: payOnDelivery,
    },
  })

  assert.deepEqual(validateOrderRequest(result.order, inventory), result)

  for (const payment of ['card', '', null, { method: payOnDelivery }]) {
    assert.deepEqual(validateOrderRequest({ ...order, payment }, inventory), {
      success: false,
      message: 'Only pay on delivery is supported.',
    })
  }

  assert.equal(
    validateOrderRequest({ ...order, key: 'invalid' }, inventory).message,
    'Invalid order key.',
  )

  assert.equal(
    validateOrderRequest({ ...order, items: undefined }, inventory).message,
    'Add at least one product to the bag.',
  )

  assert.equal(
    validateOrderRequest({ ...order, delivery: undefined }, inventory).message,
    'Enter a valid email address.',
  )
})

test('order updates require a fulfillment change or a payment acknowledgement', () => {
  assert.equal(isOrderId('FW-70172605-319b-4212-bd4a-df0f64190d46'), true)
  assert.equal(isOrderId('70172605-319b-4212-bd4a-df0f64190d46'), false)

  assert.equal(isOrderStatus('preparing'), true)
  assert.equal(isOrderStatus('constructor'), false)

  const change = { status: 'preparing', previousStatus: 'new' }

  assert.deepEqual(readOrderUpdate(change), change)

  assert.deepEqual(readOrderUpdate({ paymentReceived: true }), { paymentReceived: true })

  const invalidUpdates = [
    { ...change, paymentReceived: true },
    { ...change, previousStatus: 'unknown' },
    { status: 'shipped' },
    { paymentReceived: false },
  ]

  for (const invalid of invalidUpdates) {
    assert.equal(readOrderUpdate(invalid), undefined)
  }
})
