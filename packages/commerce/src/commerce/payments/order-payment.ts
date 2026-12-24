import * as v from 'valibot'
import { dateStringSchema } from '../validation.ts'

export const payOnDelivery = 'pay-on-delivery'
export const payOnDeliveryLabel = 'Pay on delivery'

export const cardPayment = 'card'

export const paymentMethodSchema = v.picklist([payOnDelivery, cardPayment])
export type PaymentMethod = v.InferOutput<typeof paymentMethodSchema>

export const paymentAcknowledgementSchema = v.literal(true)

export const paymentReceivedAtSchema = v.nullable(dateStringSchema)

const checkoutPaymentSchema = v.optional(v.literal(payOnDelivery), payOnDelivery)

const deliveredStatusSchema = v.literal(
  'delivered',
  'Mark the order delivered before recording payment.',
)

export function readCheckoutPaymentMethod(value: unknown) {
  const result = v.safeParse(checkoutPaymentSchema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function canRecordPayment(status: string) {
  return v.is(deliveredStatusSchema, status)
}

export function hasConsistentPaymentStatus(order: {
  status: string
  paymentReceivedAt: string | null
  payment?: PaymentMethod
}) {
  if (order.payment === cardPayment) {
    return order.paymentReceivedAt !== null
  }

  return order.paymentReceivedAt === null || canRecordPayment(order.status)
}
