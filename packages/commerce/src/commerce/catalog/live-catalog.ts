import * as v from 'valibot'
import { checkoutSkuSchema } from '../checkout/shopping-bag.ts'
import { nonNegativeIntegerSchema } from '../validation.ts'

const name = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(128))

const slug = v.pipe(v.string(), v.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), v.maxLength(96))

const id = v.pipe(v.string(), v.uuid())

const text = (limit: number) => v.pipe(v.string(), v.trim(), v.maxLength(limit))

const imageUrl = v.pipe(
  text(2048),
  v.check((value) => {
    if (!value) {
      return true
    }

    if (/^\/(?!\/)[^\\\s]*$/.test(value)) {
      return true
    }

    const url = URL.parse(value)

    return url?.protocol === 'https:' && !url.username && !url.password
  }, 'Use an HTTPS image URL or a path on this site.'),
)

const status = v.picklist(['draft', 'published', 'archived'])

const tagIds = v.pipe(
  v.array(id),
  v.maxLength(20),
  v.check((ids) => new Set(ids).size === ids.length),
)

const fields = {
  name,
  slug,
  description: text(4000),
  category: text(128),
  imageUrl,
  imageAlt: text(256),
  price: nonNegativeIntegerSchema,
  tagIds,
}

const tagSchema = v.object({ id, name })

const publicProductSchema = v.object({
  ...fields,
  sku: checkoutSkuSchema,
  stock: nonNegativeIntegerSchema,
})

const staffProductSchema = v.object({
  ...publicProductSchema.entries,
  slug: v.nullable(slug),
  status,
  revision: nonNegativeIntegerSchema,
})

export const storefrontSchema = v.object({
  products: v.array(publicProductSchema),
  tags: v.array(tagSchema),
})

const staffCatalogSchema = v.object({
  products: v.array(staffProductSchema),
  tags: v.array(tagSchema),
})

const createProduct = v.strictObject({
  ...fields,
  sku: checkoutSkuSchema,
  status: v.picklist(['draft', 'published']),
})

const updateProduct = v.strictObject({ ...fields, status, revision: nonNegativeIntegerSchema })

const tagInput = v.strictObject({ name })

const stockInput = v.strictObject({
  key: id,
  delta: v.pipe(
    v.number(),
    v.safeInteger(),
    v.minValue(-1_000_000),
    v.maxValue(1_000_000),
    v.check((value) => value !== 0),
  ),
  reason: v.pipe(text(256), v.minLength(1)),
})

export type LiveProduct = v.InferOutput<typeof publicProductSchema>

export type StaffProduct = v.InferOutput<typeof staffProductSchema>
export type StaffCatalog = v.InferOutput<typeof staffCatalogSchema>

export type CatalogTag = v.InferOutput<typeof tagSchema>

export type CreateCatalogProduct = v.InferOutput<typeof createProduct>
export type UpdateCatalogProduct = v.InferOutput<typeof updateProduct>

export type CatalogTagInput = v.InferOutput<typeof tagInput>

export type StockAdjustment = v.InferOutput<typeof stockInput>

function read<T extends v.GenericSchema>(schema: T, value: unknown): v.InferOutput<T> | undefined {
  const result = v.safeParse(schema, value, { abortEarly: true })

  return result.success ? result.output : undefined
}

export const readStaffCatalog = (value: unknown) => read(staffCatalogSchema, value)

export const readCreateCatalogProduct = (value: unknown) => read(createProduct, value)
export const readUpdateCatalogProduct = (value: unknown) => read(updateProduct, value)

export const readCatalogTagInput = (value: unknown) => read(tagInput, value)

export const readStockAdjustment = (value: unknown) => read(stockInput, value)

export const isCatalogTagId = (value: unknown): value is string => v.is(id, value)
