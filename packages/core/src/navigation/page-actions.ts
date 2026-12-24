import * as v from 'valibot'
import { arrivalCollectionSchema, arrivalFilterSchema, type PageArrival } from './page-arrival.ts'
import { objectInputSchema, sectionAnchorSchema } from '../validation.ts'

export const buttonActions = [
  { value: 'page', label: 'Go to page' },
  { value: 'section', label: 'Scroll to section' },
  { value: 'url', label: 'Open URL' },
  { value: 'back', label: 'Go back' },
] as const

export type BasicButtonAction =
  | ({ kind: 'page'; target: string; activeOn?: readonly string[] } & PageArrival)
  | { kind: 'section' | 'url'; target: string }
  | { kind: 'back' }

export interface FeatureButtonActions {
  basic: BasicButtonAction
}
export type ButtonAction = FeatureButtonActions[keyof FeatureButtonActions]

export function safeActionUrl(input: string) {
  try {
    const url = new URL(input)

    if (url.username || url.password) {
      return
    }
    if (
      url.protocol === 'https:' ||
      url.protocol === 'http:' ||
      url.protocol === 'mailto:' ||
      url.protocol === 'tel:'
    ) {
      return url.href
    }
  } catch {
    return undefined
  }
}

const pageDestination = {
  kind: v.literal('page'),
  target: v.pipe(v.string(), v.trim(), v.maxLength(128)),
  activeOn: v.optional(
    v.pipe(
      v.array(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(128))),
      v.maxLength(32),
    ),
  ),
}

const filteredPageActionSchema = v.object({
  ...pageDestination,
  filter: arrivalFilterSchema,
})

const collectionPageActionSchema = v.pipe(
  v.object({
    ...pageDestination,
    filter: v.optional(v.undefined()),
    collection: v.optional(arrivalCollectionSchema),
  }),
  v.transform(({ kind, target, collection, activeOn }) => ({
    kind,
    target,
    ...(collection !== undefined && { collection }),
    ...(activeOn?.length && { activeOn }),
  })),
)

export const basicButtonActionSchemas = [
  filteredPageActionSchema,
  collectionPageActionSchema,
  v.object({
    kind: v.literal('section'),
    target: v.pipe(v.string(), v.trim(), sectionAnchorSchema),
  }),
  v.object({
    kind: v.literal('url'),
    target: v.pipe(
      v.string(),
      v.trim(),
      v.check((target) => target === '' || safeActionUrl(target) !== undefined),
    ),
  }),
  v.object({ kind: v.literal('back') }),
] as const

export const buttonActionSchema = v.pipe(
  objectInputSchema,
  v.variant('kind', [...basicButtonActionSchemas]),
)

export function readButtonAction(value: unknown): BasicButtonAction | undefined {
  const result = v.safeParse(buttonActionSchema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}
