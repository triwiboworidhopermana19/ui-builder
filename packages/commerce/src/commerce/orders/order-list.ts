import * as v from 'valibot'
import { orderStatuses } from './orders.ts'
import { nonNegativeIntegerSchema } from '../validation.ts'

const maxSearchLength = 100
const maxSearchTerms = 8

const searchTermPattern = /\S+/g

const decimalPagePattern = /^[0-9]+$/

const searchTermsSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.transform((query) => query.slice(0, maxSearchLength).match(searchTermPattern) ?? []),
  v.transform((terms) => terms.slice(0, maxSearchTerms)),
)

const pageSchema = v.fallback(
  v.pipe(
    v.string(),
    v.trim(),
    v.regex(decimalPagePattern),
    v.transform(Number),
    nonNegativeIntegerSchema,
    v.minValue(1),
  ),
  1,
)

const orderListQuerySchema = v.object({
  terms: searchTermsSchema,
  status: v.picklist(['', ...orderStatuses]),
  page: pageSchema,
})

export function readOrderListQuery(parameters: URLSearchParams) {
  const result = v.safeParse(orderListQuerySchema, {
    terms: parameters.get('q') ?? '',
    status: parameters.get('status') ?? '',
    page: parameters.get('page'),
  })

  if (result.success) {
    return result.output
  }
}

export function orderPageCount(total: number, pageSize: number) {
  return Math.max(1, Math.ceil(total / pageSize))
}
