import * as v from 'valibot'
import { orderPageCount } from '../orders/order-list.ts'
import { orderReceiptSchema } from '../orders/order-responses.ts'
import { orderIdSchema, orderStatusSchema } from '../orders/orders.ts'
import { dateStringSchema, nonNegativeIntegerSchema } from '../validation.ts'

export const customerAccountPath = '/api/customer'

export const customerPasswordMinimum = 15
export const customerPasswordMaximum = 128

const name = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(100))

const email = v.pipe(v.string(), v.trim(), v.toLowerCase(), v.maxLength(254), v.email())

const password = v.pipe(v.string(), v.minLength(1), v.maxLength(customerPasswordMaximum))

const newPassword = v.pipe(
  v.string(),
  v.minLength(customerPasswordMinimum),
  v.maxLength(customerPasswordMaximum),
)

const token = v.pipe(v.string(), v.minLength(1), v.maxLength(2048))

const actions = {
  register: v.strictObject({ name, email, password: newPassword }),
  'sign-in': v.strictObject({ email, password }),
  'sign-out': v.strictObject({}),
  'resend-verification': v.strictObject({ email }),
  'verify-email': v.strictObject({ token }),
  'request-password-reset': v.strictObject({ email }),
  'reset-password': v.strictObject({ token, password: newPassword }),
  'orders/claim': v.strictObject({ id: orderIdSchema }),
}

const customerSession = v.object({ customer: v.nullable(v.object({ name, email })) })

const customerOrder = v.intersect([
  orderReceiptSchema,
  v.object({
    placedAt: dateStringSchema,
    status: orderStatusSchema,
    refundedAmount: v.optional(nonNegativeIntegerSchema),
  }),
])

const positiveInteger = v.pipe(nonNegativeIntegerSchema, v.minValue(1))

const customerOrderHistory = v.pipe(
  v.object({
    orders: v.array(customerOrder),
    total: nonNegativeIntegerSchema,
    page: positiveInteger,
    pageSize: positiveInteger,
  }),
  v.check(
    ({ orders, page, pageSize, total }) =>
      orders.length <= pageSize &&
      orders.length <= total &&
      page <= orderPageCount(total, pageSize),
  ),
)

export type CustomerSession = v.InferOutput<typeof customerSession>
export type CustomerOrderHistory = v.InferOutput<typeof customerOrderHistory>

function read<T extends v.GenericSchema>(schema: T, value: unknown): v.InferOutput<T> | undefined {
  const result = v.safeParse(schema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readCustomerAction<K extends keyof typeof actions>(action: K, value: unknown) {
  return read(actions[action], value)
}

export const readCustomerEmail = (value: unknown) => read(email, value)

export const readCustomerSession = (value: unknown) => read(customerSession, value)

export const readCustomerOrderHistory = (value: unknown) => read(customerOrderHistory, value)
