import type { CommerceCatalog } from './checkout/checkout-inventory.ts'
import type { readOrderListQuery } from './orders/order-list.ts'
import type { OrderDetails, OrderList, OrderReceipt } from './orders/order-responses.ts'
import type { OrderUpdate, validateOrderRequest } from './orders/orders.ts'

export * from './catalog/live-catalog.ts'
export * from './customers/customer-accounts.ts'
export * from './payments/card-checkout.ts'
export * from './staff/staff-access.ts'
export * from './staff/staff-overview.ts'

export type { CommerceCatalog, OrderDetails, OrderList, OrderReceipt, OrderUpdate }

export type CheckoutOrder = Extract<
  ReturnType<typeof validateOrderRequest>,
  { success: true }
>['order']
export type OrderListQuery = NonNullable<ReturnType<typeof readOrderListQuery>>

export const commerceRoutes = {
  catalog: '/api/commerce/catalog',
  checkout: '/api/commerce/orders',
  adminOrders: '/api/admin/orders',
  adminOverview: '/api/admin/overview',
  adminCatalog: '/api/admin/catalog',
  adminProducts: '/api/admin/products',
  adminTags: '/api/admin/tags',
} as const
