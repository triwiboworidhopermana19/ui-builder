import * as v from 'valibot'
import { checkoutRetryKeySchema } from '../checkout/checkout-retry.ts'
import { cardPayment, paymentReceivedAtSchema, type PaymentMethod } from './order-payment.ts'
import { refundsStayWithinPaidTotal } from './refund-timeline.ts'
import { dateStringSchema, nonNegativeIntegerSchema } from '../validation.ts'

export const refundedAtSchema = v.nullable(dateStringSchema)

export const refundAmountSchema = v.pipe(nonNegativeIntegerSchema, v.minValue(1))

const refundKeySchema = v.pipe(checkoutRetryKeySchema, v.toLowerCase())

const decimalRefundPattern = /^(?:[0-9]+(?:\.[0-9]{1,2})?|\.[0-9]{1,2})$/

const refundAmountTextSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(decimalRefundPattern),
  v.transform((value) => {
    const [dollars, cents = ''] = value.split('.')
    return Number(dollars + cents.padEnd(2, '0'))
  }),
  refundAmountSchema,
)

const refundHistoryEntries = {
  amount: refundAmountSchema,
  recordedAt: dateStringSchema,
  reversedAt: v.optional(dateStringSchema),
}

const reversalDateMessage = 'A refund reversal cannot be recorded before the refund.'

function hasValidReversalDate({
  recordedAt,
  reversedAt,
}: {
  recordedAt: string
  reversedAt?: string
}) {
  return reversedAt === undefined || Date.parse(reversedAt) >= Date.parse(recordedAt)
}

const refundHistoryEntrySchema = v.pipe(
  v.object(refundHistoryEntries),
  v.check((entry) => hasValidReversalDate(entry), reversalDateMessage),
)

export const refundHistorySchema = v.array(refundHistoryEntrySchema)

const refundEntryFields = { ...refundHistoryEntries, key: refundKeySchema }

const refundEntrySchema = v.pipe(
  v.object(refundEntryFields),
  v.check((entry) => hasValidReversalDate(entry), reversalDateMessage),
)

export const refundReversalEntrySchema = v.pipe(
  v.object({ ...refundEntryFields, reversedAt: dateStringSchema }),
  v.check((entry) => hasValidReversalDate(entry), reversalDateMessage),
)

export const refundEntriesSchema = v.optional(
  v.pipe(
    v.string(),
    v.parseJson(),
    v.array(refundEntrySchema),
    v.check((entries) => new Set(entries.map(({ key }) => key)).size === entries.length),
  ),
  '[]',
)

export const refundUpdateSchema = v.strictObject({
  refundRecorded: v.literal(true),
  amount: refundAmountSchema,
  key: refundKeySchema,
})

export const refundReferenceSchema = v.pipe(nonNegativeIntegerSchema, v.minValue(1))

export const refundReversalSchema = v.strictObject({ reverseRefund: refundReferenceSchema })

export type RefundEntry = v.InferOutput<typeof refundEntrySchema>
type RefundHistoryEntry = v.InferOutput<typeof refundHistoryEntrySchema>
export type RefundUpdate = v.InferOutput<typeof refundUpdateSchema>

const refundEligibilityEntries = {
  status: v.literal('delivered', 'Only delivered orders can be refunded.'),
  paymentReceivedAt: v.nonNullable(
    paymentReceivedAtSchema,
    'Record payment before recording a refund.',
  ),
  total: v.pipe(nonNegativeIntegerSchema, v.minValue(1, 'This order has no payment to refund.')),
}

const refundEligibilitySchema = v.object(refundEligibilityEntries)

export const recordedRefundSchema = v.pipe(
  v.object({ ...refundEligibilityEntries, refundedAt: dateStringSchema }),
  v.check(
    ({ paymentReceivedAt, refundedAt }) => Date.parse(refundedAt) >= Date.parse(paymentReceivedAt),
    'A refund cannot be recorded before payment was received.',
  ),
)

export type RefundableOrder = {
  status: string
  total: number
  paymentReceivedAt: string | null
  refundedAt?: string | null
  refundedAmount?: number
  payment?: PaymentMethod
}

export function readRefundAmount(input: unknown) {
  const result = v.safeParse(refundAmountTextSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function refundBalance(order: RefundableOrder) {
  return order.total - reportedRefundAmount(order)
}

function reportedRefundAmount(order: RefundableOrder) {
  return order.refundedAmount ?? (order.refundedAt ? order.total : 0)
}

export function canRecordRefund(order: RefundableOrder) {
  return refundBalance(order) > 0 && v.is(refundEligibilitySchema, order)
}

export function hasConsistentOrderRefund(order: RefundableOrder) {
  const balance = refundBalance(order)

  if (balance < 0) {
    return false
  }

  if (order.refundedAt) {
    return balance === 0 && isConsistentRefundDate(order, order.refundedAt)
  }

  if (balance === order.total) {
    return true
  }

  return balance > 0 && v.is(refundEligibilitySchema, refundEligibility(order))
}

function refundEligibility(order: RefundableOrder) {
  return order.payment === cardPayment ? { ...order, status: 'delivered' } : order
}

function isConsistentRefundDate(order: RefundableOrder, refundedAt: string) {
  return v.is(recordedRefundSchema, { ...refundEligibility(order), refundedAt })
}

function sumActiveRefundAmounts(entries: RefundHistoryEntry[]) {
  return entries.reduce((amount, entry) => amount + (entry.reversedAt ? 0 : entry.amount), 0)
}

export function readRefundedAmount(order: RefundableOrder, entries: RefundEntry[]) {
  if (!entries.length) {
    return order.refundedAt ? order.total : 0
  }

  return sumActiveRefundAmounts(entries)
}

export function readRefundHistory(order: RefundableOrder, entries: RefundEntry[]) {
  if (entries.length) {
    return entries.map(({ amount, recordedAt, reversedAt }) => ({
      amount,
      recordedAt,
      ...(reversedAt ? { reversedAt } : {}),
    }))
  }

  return order.refundedAt ? [{ amount: order.total, recordedAt: order.refundedAt }] : []
}

export function hasConsistentRefundHistory(order: RefundableOrder, history: RefundHistoryEntry[]) {
  if (sumActiveRefundAmounts(history) !== reportedRefundAmount(order)) {
    return false
  }

  const lastActiveRefund = history.filter((entry) => !entry.reversedAt).at(-1)

  if (order.refundedAt && order.refundedAt !== lastActiveRefund?.recordedAt) {
    return false
  }

  return (
    history.every((entry) => isConsistentRefundDate(order, entry.recordedAt)) &&
    refundsStayWithinPaidTotal(history, order.total)
  )
}

export function hasConsistentSavedRefunds(order: RefundableOrder, entries: RefundEntry[]) {
  const refundedAmount = readRefundedAmount(order, entries)
  const state = { ...order, refundedAmount }

  return (
    hasConsistentOrderRefund(state) &&
    (!entries.length || hasConsistentRefundHistory(state, entries))
  )
}
