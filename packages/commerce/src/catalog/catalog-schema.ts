import { availableProductSlug, catalogProductIdSchema } from './catalog-identity.ts'
import * as v from 'valibot'
import { normalizeImageSource } from '@ui-builder/core/componentDefinitions'
import { urlSlug } from '@ui-builder/core/urlSlug'
import { objectInputSchema } from '@ui-builder/core/validation'

export const maxCatalogGalleryPhotos = 8

const productTextSchema = v.pipe(v.string(), v.maxLength(128), v.trim())

const productSlugSchema = v.pipe(
  v.string(),
  v.check((slug) => urlSlug(slug) === slug),
)

const catalogPhotoSchema = v.pipe(
  objectInputSchema,
  v.object({
    source: v.pipe(v.string(), v.maxLength(2048), v.transform(normalizeImageSource), v.string()),
    alt: v.pipe(v.string(), v.maxLength(256), v.trim()),
  }),
)

const galleryPhotoSchema = v.pipe(
  catalogPhotoSchema,
  v.check((photo) => photo.source !== '', 'Gallery photos require an image source.'),
)

const gallerySchema = v.pipe(
  v.custom<unknown[]>(Array.isArray),
  v.maxLength(maxCatalogGalleryPhotos),
  v.array(galleryPhotoSchema),
)

export const catalogProductSchema = v.pipe(
  objectInputSchema,
  v.object({
    id: catalogProductIdSchema,
    name: v.pipe(productTextSchema, v.nonEmpty()),
    slug: v.optional(productSlugSchema, ''),
    sku: productTextSchema,
    maker: productTextSchema,
    category: productTextSchema,
    description: v.pipe(v.string(), v.maxLength(12_000), v.trim()),
    price: productTextSchema,
    badge: productTextSchema,
    photo: catalogPhotoSchema,
    gallery: gallerySchema,
  }),
)

type Product = v.InferOutput<typeof catalogProductSchema>

function uniqueProductField(field: 'id' | 'sku' | 'slug', message: string) {
  return v.check((products: Product[]) => {
    const values = products.map((product) => product[field]).filter(Boolean)
    return new Set(values).size === values.length
  }, message)
}

function assignMissingSlugs(products: Product[]): Product[] {
  const used = new Set(products.map(({ slug }) => slug))

  return products.map((product) => {
    if (product.slug) {
      return product
    }

    const slug = availableProductSlug(product.name, used)
    used.add(slug)
    return { ...product, slug }
  })
}

export const catalogProductsSchema = v.pipe(
  v.array(catalogProductSchema),
  uniqueProductField('id', 'Product IDs must be unique.'),
  uniqueProductField('sku', 'Product SKUs must be unique.'),
  uniqueProductField('slug', 'Product URL slugs must be unique.'),
  v.transform(assignMissingSlugs),
)
