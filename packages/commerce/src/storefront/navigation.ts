import * as v from 'valibot'

export const productParameter = 'product'
export const productSharePrefix = '#shared-product='

export const commerceButtonActions = [
  { value: 'openBag', label: 'Open shopping bag' },
  { value: 'checkout', label: 'Go to checkout' },
] as const

declare module '@ui-builder/core/pageActions' {
  interface FeatureButtonActions {
    bag: { kind: 'openBag' | 'checkout'; target?: string }
  }
}

const storeTargetSchema = v.optional(
  v.pipe(
    v.string(),
    v.maxLength(128),
    v.check((target) => target === '' || target.trim().length > 0),
    v.trim(),
  ),
)

function storeActionSchema<const Kind extends 'openBag' | 'checkout'>(kind: Kind) {
  return v.pipe(
    v.object({ kind: v.literal(kind), target: storeTargetSchema }),
    v.transform(({ kind, target }) => (target ? { kind, target } : { kind })),
  )
}

export const commerceButtonActionSchemas = [
  storeActionSchema('openBag'),
  storeActionSchema('checkout'),
] as const
