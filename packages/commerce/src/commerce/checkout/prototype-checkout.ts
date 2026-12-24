import { formatCheckoutMoney, type CheckoutInventory } from './checkout-inventory.ts'
import * as v from 'valibot'
import { checkoutRetryKeySchema, createCheckoutRetryKey } from './checkout-retry.ts'
import type { OrderReceipt } from '../orders/order-responses.ts'
import { payOnDelivery } from '../payments/order-payment.ts'
import { calculateShippingFee, type ShippingPolicy } from './shipping-policy.ts'
import { validateOrderItems, type OrderItem } from './shopping-bag.ts'

export const prototypeShipping = { fee: 600, freeAt: 10_000 }

export const prototypeStock = 12

export function describePrototypeDelivery(shipping: ShippingPolicy) {
  const fee = calculateShippingFee(shipping, 0, true)

  return fee
    ? `${formatCheckoutMoney(fee)} standard delivery. Free on orders of ${formatCheckoutMoney(shipping.freeAt)} or more.`
    : 'Free standard delivery.'
}

const prototypeReceiptSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({
    id: v.pipe(
      v.string(),
      v.check((id) => id.startsWith('DEMO-') && v.is(checkoutRetryKeySchema, id.slice(5))),
    ),
  }),
)

export function readLastPrototypeOrder(key: string) {
  try {
    const result = v.safeParse(prototypeReceiptSchema, localStorage.getItem(key))

    if (result.success) {
      return result.output.id
    }
  } catch {
    // A browser can disable storage.
  }
}

export function placePrototypeOrder(inventory: CheckoutInventory, items: OrderItem[], key: string) {
  const result = validateOrderItems(items, inventory)

  if (!result.success) {
    throw new Error(result.message)
  }

  const lines = result.items.map(({ sku, quantity }) => {
    const { name, price, stock } = inventory[sku]

    if (quantity > stock) {
      throw new Error(`Reduce the demo quantity for ${name}.`)
    }

    return { sku, name, price, quantity }
  })

  const subtotal = lines.reduce((total, line) => total + line.price * line.quantity, 0)
  const shipping = calculateShippingFee(prototypeShipping, subtotal, true)
  const total = subtotal + shipping

  if (!Number.isSafeInteger(total)) {
    throw new Error('The demo total is too large.')
  }

  const receipt: OrderReceipt = {
    id: 'DEMO-' + createCheckoutRetryKey(),
    lines,
    subtotal,
    shipping,
    total,
    payment: payOnDelivery,
  }

  try {
    localStorage.setItem(key, JSON.stringify(receipt))
  } catch {
    // The current page can still show the demo receipt.
  }

  return receipt
}
