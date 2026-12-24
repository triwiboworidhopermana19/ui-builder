import * as v from 'valibot'
import { objectInputSchema } from '../validation.ts'

export const layoutDocumentSchema = v.object({
  version: v.literal(1),
  nodes: v.array(v.unknown()),
})

const reusableOverridePathPattern =
  /^(name|(?:props|style\.(?:base|mobile|wide))\.[a-zA-Z][a-zA-Z0-9]{0,63})$/

const nonEmptyIdSchema = v.pipe(v.string(), v.nonEmpty())

export const groupIdSchema = v.pipe(
  v.string(),
  v.maxLength(128),
  v.check((id) => id.trim().length > 0),
)

export const layoutNodeSchema = v.pipe(
  objectInputSchema,
  v.object({
    id: nonEmptyIdSchema,
    type: nonEmptyIdSchema,
    name: v.optional(v.string()),
    duplicateGroupId: v.optional(groupIdSchema),
    reusableComponentId: v.optional(groupIdSchema),
    reusableLayerId: v.optional(nonEmptyIdSchema),
    reusableOverrides: v.optional(
      v.pipe(v.array(v.pipe(v.string(), v.regex(reusableOverridePathPattern))), v.maxLength(256)),
    ),
    props: objectInputSchema,
    children: v.optional(v.array(v.unknown())),
    style: v.optional(v.unknown()),
  }),
)
