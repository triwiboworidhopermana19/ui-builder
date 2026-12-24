import * as v from 'valibot'
import { nonNegativeIntegerSchema, objectInputSchema } from '../validation.ts'

export const shippingPolicySchema = v.pipe(
  objectInputSchema,
  v.object({
    fee: nonNegativeIntegerSchema,
    freeAt: nonNegativeIntegerSchema,
  }),
)

export type ShippingPolicy = v.InferOutput<typeof shippingPolicySchema>

export function readShippingPolicy(value: unknown): ShippingPolicy | undefined {
  const result = v.safeParse(shippingPolicySchema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function calculateShippingFee(policy: ShippingPolicy, subtotal: number, hasItems: boolean) {
  return hasItems && subtotal < policy.freeAt ? policy.fee : 0
}
