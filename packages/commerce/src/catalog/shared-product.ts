import * as v from 'valibot'
import { type validateLayout } from '@ui-builder/core/layout'
import { catalogProductSchema } from './catalog-schema.ts'
import { isProductCard } from '../storefront/marketplace-layers.ts'

export const sharedProductEnvelopeSchema = v.object({
  version: v.literal(1),
  product: catalogProductSchema,
  node: v.unknown(),
  brand: v.pipe(v.string(), v.maxLength(128)),
})

const sharedProductJsonSchema = v.pipe(v.string(), v.parseJson(), sharedProductEnvelopeSchema)

function restoreSharedProduct(
  envelope: v.InferOutput<typeof sharedProductEnvelopeSchema>,
  decodeLayout: typeof validateLayout,
) {
  const { brand, product } = envelope
  const node = decodeLayout({ version: 1, nodes: [envelope.node] })?.nodes[0]

  if (!product.slug || node?.type !== 'container' || !isProductCard(node)) {
    return
  }

  if (node.props.catalogProductId !== product.id) {
    return
  }

  return { version: 1 as const, product, node, brand }
}

export function readSharedProductEnvelope(value: unknown, decodeLayout: typeof validateLayout) {
  const result = v.safeParse(sharedProductEnvelopeSchema, value, { abortEarly: true })

  if (result.success) {
    return restoreSharedProduct(result.output, decodeLayout)
  }
}

export function parseSharedProductJson(json: string, decodeLayout: typeof validateLayout) {
  const result = v.safeParse(sharedProductJsonSchema, json, { abortEarly: true })

  if (result.success) {
    return restoreSharedProduct(result.output, decodeLayout)
  }
}
