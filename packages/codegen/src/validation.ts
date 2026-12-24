import * as v from 'valibot'

const exportNoticeSchema = v.object({
  page: v.string(),
  layer: v.string(),
  message: v.string(),
})

const exportFileSchema = v.union([
  v.string(),
  v.custom<Uint8Array>((value) => Object.prototype.toString.call(value) === '[object Uint8Array]'),
])

const exportFilesSchema = v.intersect([
  v.custom<Record<string, unknown>>(
    (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value),
  ),
  v.record(v.string(), exportFileSchema),
])

export const exportAdapterSchema = v.object({
  id: v.string(),
  label: v.string(),
  detail: v.string(),
  apiVersion: v.number(),
  generate: v.function(),
})

export const exportOutputSchema = v.object({
  files: exportFilesSchema,
  notices: v.optional(v.array(exportNoticeSchema)),
})
