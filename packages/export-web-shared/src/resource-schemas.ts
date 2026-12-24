import * as v from 'valibot'
import { isExtensionComponentKey } from '@ui-builder/core'

const runtimeSourcesSchema = v.strictObject({
  core: v.string(),
  catalog: v.optional(v.string()),
  navigation: v.optional(v.string()),
  carousel: v.optional(v.string()),
  countdown: v.optional(v.string()),
  'contact-form': v.optional(v.string()),
  'product-details': v.optional(v.string()),
  'shopping-bag': v.optional(v.string()),
  reviews: v.optional(v.string()),
  reporting: v.optional(v.string()),
})

export const runtimeResourceSchema = v.object({
  styles: v.string(),
  interactions: v.union([v.string(), runtimeSourcesSchema]),
})

export const iconResourceSchema = v.object({
  sprite: v.string(),
  license: v.string(),
})

export const chartResourceSchema = v.object({
  script: v.string(),
  license: v.string(),
  notice: v.string(),
})

export const webExportResourcesSchema = v.object({
  loadRuntime: v.function(),
  loadIcons: v.optional(v.function()),
  loadCharts: v.optional(v.function()),
  extensions: v.optional(
    v.record(
      v.custom<string>((key) => typeof key === 'string' && isExtensionComponentKey(key)),
      v.object({
        render: v.function(),
        styles: v.optional(v.string()),
        runtime: v.optional(
          v.object({
            html: v.pipe(v.string(), v.nonEmpty()),
            vue: v.pipe(v.string(), v.nonEmpty()),
          }),
        ),
      }),
    ),
  ),
})
