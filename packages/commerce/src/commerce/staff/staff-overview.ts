import * as v from 'valibot'
import { orderIdSchema, orderStatusSchema } from '../orders/orders.ts'
import { dateStringSchema, nonNegativeIntegerSchema } from '../validation.ts'

export const salesWindowDays = 30

export const lowStockThreshold = 5

const salesSchema = v.pipe(
  v.object({
    paid: nonNegativeIntegerSchema,
    refunded: nonNegativeIntegerSchema,
    paidOrders: nonNegativeIntegerSchema,
    daily: v.pipe(
      v.array(v.object({ date: v.pipe(v.string(), v.isoDate()), net: nonNegativeIntegerSchema })),
      v.length(salesWindowDays),
    ),
  }),
  v.check(
    ({ paid, refunded, daily }) =>
      paid >= refunded && daily.reduce((sum, day) => sum + day.net, 0) === paid - refunded,
  ),
)

const recentOrderSchema = v.object({
  id: orderIdSchema,
  placedAt: dateStringSchema,
  status: orderStatusSchema,
  customer: v.string(),
  total: nonNegativeIntegerSchema,
})

const stockSchema = v.object({
  threshold: nonNegativeIntegerSchema,
  total: nonNegativeIntegerSchema,
  products: v.array(
    v.object({ sku: v.string(), name: v.string(), stock: nonNegativeIntegerSchema }),
  ),
})

const overviewSchema = v.object({
  sales: salesSchema,
  recentOrders: v.array(recentOrderSchema),
  lowStock: stockSchema,
})

export type StaffOverview = v.InferOutput<typeof overviewSchema>

export function readStaffOverview(value: unknown) {
  const result = v.safeParse(overviewSchema, value)

  if (result.success) {
    return result.output
  }
}
