import * as v from 'valibot'
import { shippingPolicySchema } from './shipping-policy.ts'
import { checkoutSkuSchema } from './shopping-bag.ts'
import { nonNegativeIntegerSchema, objectInputSchema } from '../validation.ts'
import { storefrontSchema } from '../catalog/live-catalog.ts'

const checkoutCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatCheckoutMoney(cents: number) {
  return checkoutCurrency.format(cents / 100)
}

const productSchema = v.pipe(
  objectInputSchema,
  v.object({
    name: v.string(),
    price: nonNegativeIntegerSchema,
    stock: nonNegativeIntegerSchema,
  }),
)

const inventorySchema = v.pipe(
  objectInputSchema,
  v.transform((products) => Object.entries(products)),
  v.array(v.tuple([checkoutSkuSchema, productSchema])),
  v.transform((entries) => Object.fromEntries(entries)),
)

const catalogSchema = v.pipe(
  objectInputSchema,
  v.object({
    products: inventorySchema,
    shipping: shippingPolicySchema,
    storefront: v.optional(storefrontSchema),
    cardCheckout: v.optional(v.boolean()),
  }),
)

const checkoutPricePattern = /^\$?\d{1,7}(?:\.\d{1,2})?$/

const checkoutPriceSchema = v.pipe(
  v.string(),
  v.transform((price) => price.replaceAll(',', '').trim()),
  v.regex(checkoutPricePattern),
  v.transform((price) => {
    const [dollars, fraction = ''] = price.replace('$', '').split('.')

    return Number(dollars) * 100 + Number(fraction.padEnd(2, '0'))
  }),
)

export type CheckoutProduct = v.InferOutput<typeof productSchema>
export type CheckoutInventory = Readonly<v.InferOutput<typeof inventorySchema>>

export type CommerceCatalog = v.InferOutput<typeof catalogSchema>

export function isInventoryStock(value: unknown): value is number {
  return v.is(nonNegativeIntegerSchema, value)
}

export function readCheckoutPrice(input: unknown): number | undefined {
  const result = v.safeParse(checkoutPriceSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readCheckoutInventory(input: unknown): CheckoutInventory | undefined {
  const result = v.safeParse(inventorySchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readCommerceCatalog(input: unknown): CommerceCatalog | undefined {
  const result = v.safeParse(catalogSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}
