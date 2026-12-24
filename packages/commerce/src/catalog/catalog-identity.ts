import * as v from 'valibot'
import { availableUrlSlug } from '@ui-builder/core/urlSlug'

const catalogProductIdPattern = /^[a-zA-Z0-9_-]{1,128}$/
export const catalogProductIdSchema = v.pipe(v.string(), v.regex(catalogProductIdPattern))

export function availableProductSlug(name: string, used: ReadonlySet<string>) {
  return availableUrlSlug(name, used, 'product')
}
