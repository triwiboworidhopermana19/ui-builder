import * as v from 'valibot'
import { objectInputSchema } from '../validation.ts'

export const maxBagQuantity = 99

const checkoutSkuPattern = /^[a-z0-9][a-z0-9_-]{0,63}$/i
export const checkoutSkuSchema = v.pipe(v.string(), v.regex(checkoutSkuPattern))

export const bagQuantitySchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(1),
  v.maxValue(maxBagQuantity),
)

const bagItemObject = v.object({
  sku: v.pipe(v.string(), v.nonEmpty()),
  quantity: bagQuantitySchema,
  name: v.string(),
  price: v.optional(v.union([v.string(), v.pipe(v.number(), v.finite())])),
})

const bagItemSchema = v.pipe(objectInputSchema, bagItemObject)

const addProductJsonSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.omit(bagItemObject, ['quantity']),
  v.transform((product) => ({ ...product, quantity: 1 })),
)

const directPurchaseSchema = v.object({
  sku: checkoutSkuSchema,
  quantity: v.pipe(v.string(), v.transform(Number), bagQuantitySchema),
})

const orderLineSchema = v.object({ sku: v.string(), quantity: v.optional(v.unknown()) })

const orderItemsSchema = v.pipe(v.custom<unknown[]>(Array.isArray), v.minLength(1))

export type OrderItem = { sku: string; quantity: number }

export function isBagQuantity(value: unknown): value is number {
  return v.is(bagQuantitySchema, value)
}

export function isCheckoutSku(value: unknown): value is string {
  return v.is(checkoutSkuSchema, value)
}

export function readBagItem(input: unknown) {
  const result = v.safeParse(bagItemSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function parseAddProductJson(source: unknown) {
  const result = v.safeParse(addProductJsonSchema, source, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readSavedBag(input: unknown) {
  if (!Array.isArray(input)) {
    return []
  }

  const rows = new Map<string, NonNullable<ReturnType<typeof readBagItem>>>()

  for (const candidate of input) {
    const item = readBagItem(candidate)

    if (item && !rows.has(item.sku)) {
      rows.set(item.sku, item)
    }
  }

  return [...rows.values()]
}

export function readBuyNowItem(sku: unknown, quantity: unknown): OrderItem | undefined {
  const result = v.safeParse(directPurchaseSchema, { sku, quantity }, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function validateOrderItems(input: unknown, inventory?: Readonly<Record<string, unknown>>) {
  const result = v.safeParse(orderItemsSchema, input, { abortEarly: true })

  if (!result.success || (inventory && result.output.length > Object.keys(inventory).length)) {
    return { success: false, message: 'Add at least one product to the bag.' } as const
  }

  const acceptsSku = inventory ? (sku: string) => Object.hasOwn(inventory, sku) : isCheckoutSku
  const items: OrderItem[] = []

  const skus = new Set<string>()

  for (const candidate of result.output) {
    const line = v.safeParse(orderLineSchema, candidate, { abortEarly: true })

    if (!line.success || !acceptsSku(line.output.sku) || skus.has(line.output.sku)) {
      return { success: false, message: 'The bag contains an unavailable product.' } as const
    }

    const { sku, quantity } = line.output

    if (!isBagQuantity(quantity)) {
      return { success: false, message: 'Enter a valid quantity for each product.' } as const
    }

    skus.add(sku)
    items.push({ sku, quantity })
  }

  return { success: true, items } as const
}
