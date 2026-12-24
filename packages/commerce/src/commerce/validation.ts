import * as v from 'valibot'

export const nonNegativeIntegerSchema = v.pipe(v.number(), v.safeInteger(), v.minValue(0))

export const dateStringSchema = v.pipe(
  v.string(),
  v.check((date) => Number.isFinite(Date.parse(date))),
)

export const objectInputSchema = v.custom<Record<string, unknown>>(
  (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
)
