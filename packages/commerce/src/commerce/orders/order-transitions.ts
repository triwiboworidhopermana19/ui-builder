import * as v from 'valibot'

export const orderTransitions = {
  new: ['preparing', 'cancelled'],
  preparing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
} as const

export type OrderStatus = keyof typeof orderTransitions

export const orderStatuses = Object.keys(orderTransitions) as OrderStatus[]

export const orderStatusSchema = v.picklist(orderStatuses)

export function nextOrderStatuses(status: OrderStatus): readonly OrderStatus[] {
  return orderTransitions[status]
}
