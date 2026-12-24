import * as v from 'valibot'
import { deliverySchema } from '../checkout/delivery-fields.ts'
import { orderPageCount } from './order-list.ts'
import {
  hasConsistentPaymentStatus,
  paymentMethodSchema,
  paymentReceivedAtSchema,
} from '../payments/order-payment.ts'
import {
  hasConsistentOrderRefund,
  hasConsistentRefundHistory,
  refundedAtSchema,
  refundHistorySchema,
} from '../payments/order-refund.ts'
import {
  nextOrderStatuses,
  orderIdSchema,
  orderStatuses,
  orderStatusSchema,
  type OrderStatus,
} from './orders.ts'
import { bagQuantitySchema } from '../checkout/shopping-bag.ts'
import { dateStringSchema, nonNegativeIntegerSchema } from '../validation.ts'

const positiveInteger = v.pipe(nonNegativeIntegerSchema, v.minValue(1))

const orderLineSchema = v.object({
  sku: v.string(),
  name: v.string(),
  price: nonNegativeIntegerSchema,
  quantity: bagQuantitySchema,
})

const receiptBreakdown = {
  lines: v.pipe(v.array(orderLineSchema), v.nonEmpty()),
  subtotal: nonNegativeIntegerSchema,
  shipping: nonNegativeIntegerSchema,
}

function hasConsistentLineTotals({
  lines,
  subtotal,
  shipping,
  total,
}: {
  lines: { price: number; quantity: number }[]
  subtotal: number
  shipping: number
  total: number
}) {
  let lineSubtotal = 0

  for (const line of lines) {
    const lineTotal = line.price * line.quantity

    if (!Number.isSafeInteger(lineTotal)) {
      return false
    }

    lineSubtotal += lineTotal

    if (!Number.isSafeInteger(lineSubtotal)) {
      return false
    }
  }

  const expectedTotal = subtotal + shipping
  return lineSubtotal === subtotal && Number.isSafeInteger(expectedTotal) && total === expectedTotal
}

export const orderReceiptSchema = v.pipe(
  v.object({
    id: orderIdSchema,
    ...receiptBreakdown,
    total: nonNegativeIntegerSchema,
    payment: paymentMethodSchema,
  }),
  v.check((order) => hasConsistentLineTotals(order)),
)

const orderSummaryEntries = {
  id: orderIdSchema,
  placedAt: dateStringSchema,
  status: orderStatusSchema,
  statusChangedAt: dateStringSchema,
  paymentReceivedAt: paymentReceivedAtSchema,
  payment: v.optional(paymentMethodSchema),
  refundedAt: v.optional(refundedAtSchema),
  refundedAmount: v.optional(nonNegativeIntegerSchema),
  customer: v.string(),
  quantity: positiveInteger,
  total: nonNegativeIntegerSchema,
}

const orderSummarySchema = v.pipe(
  v.object(orderSummaryEntries),
  v.check((order) => hasConsistentPaymentStatus(order)),
  v.check((order) => hasConsistentOrderRefund(order)),
)

const orderDetailsSchema = v.pipe(
  v.object({
    ...orderSummaryEntries,
    ...receiptBreakdown,
    delivery: deliverySchema,
    nextStatuses: v.array(orderStatusSchema),
    refundHistory: v.optional(refundHistorySchema),
  }),
  v.check((order) => hasConsistentPaymentStatus(order)),
  v.check((order) => hasConsistentOrderRefund(order)),
  v.check((order) => hasConsistentLineTotals(order)),
  v.check(({ lines, quantity }) => {
    let lineQuantity = 0

    for (const line of lines) {
      lineQuantity += line.quantity

      if (!Number.isSafeInteger(lineQuantity)) {
        return false
      }
    }

    return lineQuantity === quantity
  }),
  v.check(
    (order) =>
      order.refundHistory === undefined || hasConsistentRefundHistory(order, order.refundHistory),
  ),
  v.check(({ status, nextStatuses }) => {
    const allowed = nextOrderStatuses(status)

    return (
      new Set(nextStatuses).size === nextStatuses.length &&
      nextStatuses.every((next) => allowed.includes(next))
    )
  }),
)

const statusCountEntries = Object.fromEntries(
  orderStatuses.map((status) => [status, nonNegativeIntegerSchema]),
) as Record<OrderStatus, typeof nonNegativeIntegerSchema>

const orderListSchema = v.pipe(
  v.object({
    orders: v.array(orderSummarySchema),
    counts: v.object(statusCountEntries),
    total: nonNegativeIntegerSchema,
    page: positiveInteger,
    pageSize: positiveInteger,
  }),
  v.check(({ orders, counts, total, page, pageSize }) => {
    if (page > orderPageCount(total, pageSize)) {
      return false
    }

    const expectedRows = Math.min(pageSize, total - (page - 1) * pageSize)

    if (orders.length !== expectedRows) {
      return false
    }

    if (new Set(orders.map(({ id }) => id)).size !== orders.length) {
      return false
    }

    let allStatusesTotal = 0
    const pageCounts = Object.fromEntries(orderStatuses.map((status) => [status, 0])) as Record<
      OrderStatus,
      number
    >

    for (const status of orderStatuses) {
      allStatusesTotal += counts[status]

      if (!Number.isSafeInteger(allStatusesTotal)) {
        return false
      }
    }

    for (const order of orders) {
      pageCounts[order.status] += 1
    }

    return (
      (total === allStatusesTotal ||
        orderStatuses.some(
          (status) => total === counts[status] && pageCounts[status] === orders.length,
        )) &&
      orderStatuses.every((status) => pageCounts[status] <= counts[status])
    )
  }),
)

const orderErrorSchema = v.object({ error: v.pipe(v.string(), v.nonEmpty()) })

export type OrderReceipt = v.InferOutput<typeof orderReceiptSchema>
export type OrderDetails = v.InferOutput<typeof orderDetailsSchema>
export type OrderList = v.InferOutput<typeof orderListSchema>
export type OrderSummary = v.InferOutput<typeof orderSummarySchema>

export function readOrderReceipt(input: unknown): OrderReceipt | undefined {
  const result = v.safeParse(orderReceiptSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readOrderDetails(input: unknown): OrderDetails | undefined {
  const result = v.safeParse(orderDetailsSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readOrderList(input: unknown): OrderList | undefined {
  const result = v.safeParse(orderListSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readOrderError(input: unknown): string | undefined {
  const result = v.safeParse(orderErrorSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output.error
  }
}
