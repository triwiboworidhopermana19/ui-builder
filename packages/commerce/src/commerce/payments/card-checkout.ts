import * as v from 'valibot'
import { orderReceiptSchema } from '../orders/order-responses.ts'
import { cardPayment } from './order-payment.ts'

export const cardCheckoutPath = '/api/commerce/card-checkout'
export const cardStatusPath = '/api/commerce/card-status'
export const stripeWebhookPath = '/api/commerce/stripe/webhook'

function isStripeCheckoutUrl(value: string) {
  const url = URL.parse(value)

  return url?.origin === 'https://checkout.stripe.com' && !url.username && !url.password
}

const key = v.pipe(v.string(), v.uuid())

const cardReceipt = v.pipe(
  orderReceiptSchema,
  v.check((receipt) => receipt.payment === cardPayment),
)

const statusRequest = v.strictObject({ key, cancel: v.optional(v.boolean()) })

const statusResponse = v.variant('state', [
  v.object({
    key,
    state: v.literal('pending'),
    checkoutUrl: v.optional(v.pipe(v.string(), v.check(isStripeCheckoutUrl))),
  }),
  v.object({ key, state: v.literal('expired') }),
  v.object({ key, state: v.literal('paid'), receipt: cardReceipt }),
])

export function readCardStatusRequest(value: unknown) {
  const result = v.safeParse(statusRequest, value)

  if (result.success) {
    return result.output
  }
}

export function readCardStatus(value: unknown) {
  const result = v.safeParse(statusResponse, value)

  if (result.success) {
    return result.output
  }
}
