import * as v from 'valibot'

const hexColorPattern = /^#[0-9a-f]{6}$/i
const sectionAnchorPattern = /^[a-z0-9-]{0,60}$/

export const hexColorSchema = v.pipe(v.string(), v.regex(hexColorPattern))

export const sectionAnchorSchema = v.pipe(v.string(), v.regex(sectionAnchorPattern))

export const displayNameSchema = v.pipe(v.string(), v.maxLength(80), v.trim(), v.nonEmpty())

export const objectInputSchema = v.custom<Record<string, unknown>>(
  (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
)

export function numberBetween(min: number, max: number) {
  return v.pipe(v.number(), v.minValue(min), v.maxValue(max))
}

export function removeUndefinedEntries<Entries extends object>(entries: Entries): Entries {
  for (const key of Object.keys(entries) as (keyof Entries)[]) {
    if (entries[key] === undefined) {
      delete entries[key]
    }
  }

  return entries
}
