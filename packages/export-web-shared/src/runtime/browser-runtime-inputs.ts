import { dashboardPeriods, dashboardViews } from '@ui-builder/dashboard/dashboardOptions'
import { formatCheckoutMoney } from '@ui-builder/commerce/checkoutInventory'
import {
  createDeliveryLocationStore,
  deliveryLocationLabel,
  validateDelivery,
} from '@ui-builder/commerce/deliveryFields'
import { placePrototypeOrder, prototypeShipping } from '@ui-builder/commerce/prototype-checkout'
import { bagQuantitySchema, checkoutSkuSchema } from '@ui-builder/commerce/shoppingBag'
import { calculateShippingFee } from '@ui-builder/commerce/shippingPolicy'
import * as v from 'valibot'

const unsignedIntegerPattern = /^[0-9]+$/
const dailyUtcTimePattern = /^(?:[01]\d|2[0-3]):[0-5]\dZ$/
// eslint-disable-next-line no-control-regex -- Gallery URLs reject control characters and backslashes.
const invalidImageUrlCharacters = /[\u0000-\u001f\u007f\\]/
const defaultSearchDelay = 250
const maxSearchDelay = 2000
const maxCarouselColumns = 6

const integerAttribute = v.pipe(
  v.string(),
  v.regex(unsignedIntegerPattern),
  v.transform(Number),
  v.safeInteger(),
)

const cartLine = v.pipe(
  v.object({
    sku: checkoutSkuSchema,
    name: v.string(),
    price: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
    stock: bagQuantitySchema,
    quantity: bagQuantitySchema,
    thumbnail: v.optional(v.string()),
  }),
  v.check(({ price, stock, quantity }) => quantity <= stock && Number.isSafeInteger(price * stock)),
)

const stepAttribute = v.pipe(v.picklist(['-1', '1']), v.transform(Number))

const ratingAttribute = v.pipe(v.picklist(['1', '2', '3', '4', '5']), v.transform(Number))

const reviewSortInput = v.picklist(['helpful', 'newest', 'highest'])

const periodInput = v.picklist(dashboardPeriods.map(({ value }) => value))

const viewInput = v.picklist(dashboardViews)

const dailyTimeInput = v.pipe(v.string(), v.trim(), v.regex(dailyUtcTimePattern))

const dateInput = v.pipe(v.string(), v.trim(), v.transform(Date.parse), v.finite())

const imageSourceInput = v.pipe(
  v.string(),
  v.trim(),
  v.nonEmpty(),
  v.check((source) => {
    if (invalidImageUrlCharacters.test(source)) {
      return false
    }
    if (source.startsWith('//')) {
      return false
    }

    try {
      const url = new URL(source, 'https://assets.invalid/')

      return (
        (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password
      )
    } catch {
      return false
    }
  }),
)

function readInput<Schema extends v.GenericSchema>(
  schema: Schema,
  value: unknown,
): v.InferOutput<Schema> | undefined {
  const result = v.safeParse(schema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export const browserInputs = {
  money: formatCheckoutMoney,
  cartNumber: (value: unknown) => readInput(integerAttribute, value),
  cartLine: (value: unknown) => readInput(cartLine, value),
  cartShipping: (subtotal: number, hasItems: boolean) =>
    calculateShippingFee(prototypeShipping, subtotal, hasItems),
  validateDelivery,
  deliveryLocation: {
    createStore: createDeliveryLocationStore,
    label: deliveryLocationLabel,
  },
  placeDemoOrder(rows: v.InferOutput<typeof cartLine>[], key: string) {
    const inventory = Object.fromEntries(rows.map(({ sku, ...product }) => [sku, product]))

    return placePrototypeOrder(inventory, rows, key)
  },
  searchDelay(value: unknown) {
    const delay = readInput(integerAttribute, value)

    return delay !== undefined && delay <= maxSearchDelay ? delay : defaultSearchDelay
  },
  carouselColumns(value: unknown) {
    const columns = readInput(integerAttribute, value)

    return columns && columns <= maxCarouselColumns ? columns : 1
  },
  catalogLimit: (value: unknown) => readInput(integerAttribute, value) ?? 0,
  index(value: unknown, size: number) {
    const index = readInput(integerAttribute, value)

    if (index !== undefined && index < size) {
      return index
    }
  },
  step: (value: unknown) => readInput(stepAttribute, value),
  rating: (value: unknown) => readInput(ratingAttribute, value),
  reviewSort: (value: unknown) => readInput(reviewSortInput, value) ?? 'helpful',
  period: (value: unknown) => readInput(periodInput, value),
  view: (value: unknown) => readInput(viewInput, value),
  imageSource: (value: unknown) => readInput(imageSourceInput, value),
  date: (value: unknown) => readInput(dateInput, value),
  dailyTime: (value: unknown) => readInput(dailyTimeInput, value),
}
