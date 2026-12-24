import * as v from 'valibot'
import { objectInputSchema } from '../validation.ts'

const arrivalFilterKeyPattern = /^[a-z][a-z0-9-]{0,47}$/

export const arrivalCollectionSchema = v.pipe(v.string(), v.maxLength(128), v.trim())

export const arrivalFilterSchema = v.pipe(
  objectInputSchema,
  v.object({
    target: v.pipe(
      v.string(),
      v.maxLength(128),
      v.check((target) => target.trim().length > 0),
    ),
    key: v.pipe(v.string(), v.regex(arrivalFilterKeyPattern)),
    value: v.pipe(v.string(), v.maxLength(256)),
  }),
)

export type ArrivalFilter = v.InferOutput<typeof arrivalFilterSchema>
export type PageArrival = { collection?: string; filter?: ArrivalFilter }

export function readArrivalFilter(input: unknown): ArrivalFilter | undefined {
  const result = v.safeParse(arrivalFilterSchema, input, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function readPageArrival(params: URLSearchParams): PageArrival {
  const filter = readArrivalFilter({
    target: params.get('filterTarget'),
    key: params.get('filter'),
    value: params.get('filterValue'),
  })

  if (filter) {
    return { filter }
  }

  const collection = v.safeParse(arrivalCollectionSchema, params.get('collection'))

  return { collection: collection.success ? collection.output : undefined }
}

export function writePageArrival(params: URLSearchParams, arrival?: PageArrival) {
  for (const key of ['collection', 'filterTarget', 'filter', 'filterValue']) {
    params.delete(key)
  }

  if (arrival?.filter) {
    params.set('filterTarget', arrival.filter.target)
    params.set('filter', arrival.filter.key)
    params.set('filterValue', arrival.filter.value)
  } else if (arrival?.collection !== undefined) {
    params.set('collection', arrival.collection)
  }
}
