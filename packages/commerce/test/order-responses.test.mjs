import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readSavedCheckoutAttempt } from '@ui-builder/commerce/checkoutRetry'
import { payOnDelivery } from '@ui-builder/commerce/orderPayment'
import {
  readOrderDetails,
  readOrderError,
  readOrderList,
  readOrderReceipt,
} from '@ui-builder/commerce/orderResponses'

const delivery = {
  name: 'Taylor Green',
  email: 'taylor@example.com',
  address: '25 Oak Lane',
  city: 'Portland',
  postalCode: '97201',
}

const receipt = {
  id: 'FW-70172605-319b-4212-bd4a-df0f64190d46',
  lines: [{ sku: 'mug', name: 'Glazed mug', price: 1200, quantity: 1 }],
  subtotal: 1200,
  shipping: 600,
  total: 1800,
  payment: payOnDelivery,
}

test('order responses validate receipts, dashboard records, and pagination', () => {
  assert.deepEqual(readOrderReceipt({ ...receipt, ignored: true }), receipt)

  assert.equal(readOrderReceipt({ ...receipt, total: 0 }), undefined)

  assert.equal(readOrderReceipt({ ...receipt, payment: 'card' })?.payment, 'card')
  assert.equal(readOrderReceipt({ ...receipt, payment: 'unsupported' }), undefined)

  assert.equal(readOrderReceipt({ ...receipt, lines: [] }), undefined)
  assert.equal(readOrderReceipt({ ...receipt, subtotal: 0 }), undefined)
  assert.equal(
    readOrderReceipt({ ...receipt, lines: [{ ...receipt.lines[0], price: 1300 }] }),
    undefined,
  )

  assert.equal(
    readOrderReceipt({
      ...receipt,
      total: Number.MAX_SAFE_INTEGER,
      shipping: Number.MAX_SAFE_INTEGER,
    }),
    undefined,
  )

  assert.equal(
    readOrderReceipt({ ...receipt, lines: [{ ...receipt.lines[0], quantity: 100 }] }),
    undefined,
  )

  const summary = {
    id: receipt.id,
    placedAt: '2026-11-28T13:00:00.000Z',
    status: 'new',
    statusChangedAt: '2026-11-28T13:00:00.000Z',
    paymentReceivedAt: null,
    customer: delivery.name,
    quantity: 1,
    total: receipt.total,
  }

  const list = {
    orders: [summary],
    counts: { new: 1, preparing: 0, shipped: 0, delivered: 0, cancelled: 0 },
    total: 1,
    page: 1,
    pageSize: 15,
  }

  const details = {
    ...summary,
    lines: receipt.lines,
    subtotal: receipt.subtotal,
    shipping: receipt.shipping,
    delivery,
    nextStatuses: ['preparing', 'cancelled'],
  }

  assert.deepEqual(readOrderList(list), list)

  const filteredList = {
    ...list,
    orders: [{ ...summary, status: 'preparing' }],
    counts: { new: 3, preparing: 1, shipped: 0, delivered: 0, cancelled: 0 },
    total: 1,
  }

  assert.deepEqual(readOrderList(filteredList), filteredList)

  const secondOrder = {
    ...summary,
    id: 'FW-70172605-319b-4212-bd4a-df0f64190d47',
    status: 'preparing',
  }

  assert.equal(
    readOrderList({
      ...list,
      orders: [summary, secondOrder],
      counts: { ...list.counts, new: 2, preparing: 1 },
      total: 2,
    }),
    undefined,
  )

  assert.equal(
    readOrderList({
      ...list,
      orders: [summary, summary],
      counts: { ...list.counts, new: 2 },
      total: 2,
    }),
    undefined,
  )

  assert.equal(readOrderList({ ...list, counts: { ...list.counts, new: 0 } }), undefined)
  assert.equal(readOrderList({ ...list, total: 2 }), undefined)

  assert.deepEqual(readOrderList({ ...list, total: 1, counts: { ...list.counts, preparing: 2 } }), {
    ...list,
    total: 1,
    counts: { ...list.counts, preparing: 2 },
  })
  assert.equal(readOrderList({ ...list, counts: { new: 1 } }), undefined)

  assert.equal(readOrderList({ ...list, page: 0 }), undefined)
  assert.equal(readOrderList({ ...list, page: 2 }), undefined)
  assert.equal(readOrderList({ ...list, orders: [], total: 1 }), undefined)
  assert.equal(readOrderList({ ...list, pageSize: 1, orders: [summary, summary] }), undefined)

  assert.deepEqual(readOrderDetails(details), details)
  assert.equal(readOrderDetails({ ...details, subtotal: 0 }), undefined)

  assert.equal(readOrderDetails({ ...details, quantity: 2 }), undefined)

  assert.equal(readOrderDetails({ ...details, placedAt: 'unknown' }), undefined)

  assert.equal(readOrderDetails({ ...details, nextStatuses: ['unknown'] }), undefined)
  assert.equal(readOrderDetails({ ...details, nextStatuses: ['delivered'] }), undefined)
  assert.equal(
    readOrderDetails({ ...details, nextStatuses: ['preparing', 'preparing'] }),
    undefined,
  )

  const paymentReceivedAt = '2026-11-29T13:00:00.000Z'
  const delivered = { ...details, status: 'delivered', nextStatuses: [], paymentReceivedAt }

  assert.equal(readOrderDetails({ ...details, paymentReceivedAt }), undefined)

  assert.deepEqual(readOrderDetails(delivered), delivered)
  assert.equal(readOrderDetails({ ...delivered, paymentReceivedAt: 'unknown' }), undefined)

  const refundedAt = '2026-11-30T13:00:00.000Z'

  assert.deepEqual(readOrderDetails({ ...delivered, refundedAt }), { ...delivered, refundedAt })
  assert.equal(readOrderDetails({ ...delivered, refundedAt, paymentReceivedAt: null }), undefined)
  assert.equal(readOrderDetails({ ...delivered, refundedAt: details.placedAt }), undefined)

  const partiallyRefunded = { ...delivered, refundedAt: null, refundedAmount: 100 }

  assert.deepEqual(readOrderDetails(partiallyRefunded), partiallyRefunded)
  assert.equal(
    readOrderDetails({ ...partiallyRefunded, refundedAmount: delivered.total + 1 }),
    undefined,
  )
  assert.equal(readOrderDetails({ ...partiallyRefunded, refundedAt }), undefined)

  const refundHistory = [{ amount: 100, recordedAt: refundedAt }]

  assert.deepEqual(readOrderDetails({ ...partiallyRefunded, refundHistory }), {
    ...partiallyRefunded,
    refundHistory,
  })
  assert.equal(readOrderDetails({ ...partiallyRefunded, refundHistory: [] }), undefined)

  assert.equal(
    readOrderDetails({
      ...partiallyRefunded,
      refundHistory: [{ amount: 99, recordedAt: refundedAt }],
    }),
    undefined,
  )

  assert.equal(
    readOrderDetails({
      ...partiallyRefunded,
      refundHistory: [{ amount: 100, recordedAt: details.placedAt }],
    }),
    undefined,
  )

  assert.equal(
    readOrderDetails({
      ...delivered,
      refundedAt,
      refundHistory: [{ amount: delivered.total, recordedAt: paymentReceivedAt }],
    }),
    undefined,
  )

  const reversedHistory = [{ ...refundHistory[0], reversedAt: '2026-12-01T13:00:00.000Z' }]
  const reversed = { ...partiallyRefunded, refundedAmount: 0, refundHistory: reversedHistory }

  assert.deepEqual(readOrderDetails(reversed), reversed)

  assert.equal(readOrderDetails({ ...reversed, refundedAmount: 100 }), undefined)

  assert.equal(
    readOrderDetails({
      ...reversed,
      refundHistory: [{ ...refundHistory[0], reversedAt: paymentReceivedAt }],
    }),
    undefined,
  )

  const reversalTime = '2026-12-02T13:00:00.000Z'
  const replaced = {
    ...partiallyRefunded,
    refundHistory: [
      { amount: delivered.total, recordedAt: refundedAt, reversedAt: reversalTime },
      { amount: 100, recordedAt: reversalTime },
    ],
  }

  assert.deepEqual(readOrderDetails(replaced), replaced)

  assert.equal(
    readOrderDetails({
      ...replaced,
      refundHistory: [
        replaced.refundHistory[0],
        { amount: 100, recordedAt: '2026-12-01T13:00:00.000Z' },
      ],
    }),
    undefined,
  )

  const sameTick = {
    ...replaced,
    refundHistory: [
      { amount: delivered.total, recordedAt: reversalTime, reversedAt: reversalTime },
      replaced.refundHistory[1],
    ],
  }

  assert.deepEqual(readOrderDetails(sameTick), sameTick)

  assert.equal(readOrderError({ error: 1 }), undefined)
})

test('saved checkout attempts accept UUID browser keys and require a request digest', () => {
  const attempt = { key: '01234567-89ab-cdef-0123-456789abcdef', signature: 'a'.repeat(64) }

  assert.deepEqual(readSavedCheckoutAttempt(JSON.stringify(attempt)), attempt)

  assert.equal(
    readSavedCheckoutAttempt(JSON.stringify({ ...attempt, signature: JSON.stringify(delivery) })),
    undefined,
  )
  assert.equal(readSavedCheckoutAttempt('{'), undefined)
})
