import * as v from 'valibot'
import { orderRequestKeySchema } from '../checkout/checkout-retry.ts'
import { validateDelivery } from '../checkout/delivery-fields.ts'
import {
  paymentAcknowledgementSchema,
  readCheckoutPaymentMethod,
} from '../payments/order-payment.ts'
import { refundReversalSchema, refundUpdateSchema } from '../payments/order-refund.ts'
import { orderStatusSchema, type OrderStatus } from './order-transitions.ts'
import { validateOrderItems } from '../checkout/shopping-bag.ts'
import { objectInputSchema } from '../validation.ts'

export {
  nextOrderStatuses,
  orderStatuses,
  orderStatusSchema,
  orderTransitions,
  type OrderStatus,
} from './order-transitions.ts'

const orderIdPattern = /^FW-[a-f0-9-]{36}$/i

export const orderIdSchema = v.pipe(v.string(), v.regex(orderIdPattern))

const orderEnvelopeSchema = v.pipe(
  objectInputSchema,
  v.object({
    key: orderRequestKeySchema,
    items: v.optional(v.unknown()),
    delivery: v.optional(v.unknown()),
    payment: v.optional(v.unknown()),
  }),
)

export function validateOrderRequest(
  input: unknown,
  inventory?: Readonly<Record<string, unknown>>,
) {
  const request = v.safeParse(orderEnvelopeSchema, input, { abortEarly: true })

  if (!request.success) {
    return { success: false, message: 'Invalid order key.' } as const
  }

  const { key, items, delivery } = request.output
  const bag = validateOrderItems(items, inventory)

  if (!bag.success) {
    return bag
  }

  const address = validateDelivery(delivery)

  if (!address.success) {
    return address
  }

  const payment = readCheckoutPaymentMethod(request.output.payment)

  if (!payment) {
    return { success: false, message: 'Only pay on delivery is supported.' } as const
  }

  return {
    success: true,
    order: {
      key,
      items: bag.items.sort((a, b) => a.sku.localeCompare(b.sku)),
      delivery: address.delivery,
      payment,
    },
  } as const
}

const orderUpdateSchema = v.pipe(
  objectInputSchema,
  v.union([
    v.object({
      paymentReceived: paymentAcknowledgementSchema,
      status: v.optional(v.undefined()),
      refundRecorded: v.optional(v.undefined()),
      reverseRefund: v.optional(v.undefined()),
    }),
    v.object({
      status: orderStatusSchema,
      previousStatus: orderStatusSchema,
      paymentReceived: v.optional(v.undefined()),
      refundRecorded: v.optional(v.undefined()),
      reverseRefund: v.optional(v.undefined()),
    }),
    v.strictObject({ refundRecorded: v.literal(true) }),
    refundUpdateSchema,
    refundReversalSchema,
  ]),
)

export type OrderUpdate = v.InferOutput<typeof orderUpdateSchema>

export function isOrderId(value: unknown): value is string {
  return v.is(orderIdSchema, value)
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return v.is(orderStatusSchema, value)
}

export function readOrderUpdate(value: unknown): OrderUpdate | undefined {
  const result = v.safeParse(orderUpdateSchema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}
