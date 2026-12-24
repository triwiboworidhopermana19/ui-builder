import * as v from 'valibot'
import { hexColorSchema } from '../validation.ts'
import { normalizeImageSource } from './component-field-metadata.ts'

type ValueField =
  | { control: 'text' | 'textarea' | 'color' | 'image-source'; defaultValue: string }
  | { control: 'toggle'; defaultValue: boolean }
  | { control: 'select'; defaultValue: string; options: readonly { value: string }[] }

const imageSourceSchema = v.pipe(v.string(), v.transform(normalizeImageSource), v.string())

export function fieldValueSchema(field: ValueField) {
  switch (field.control) {
    case 'select':
      return v.optional(v.picklist(field.options.map(({ value }) => value)), field.defaultValue)
    case 'toggle':
      return v.optional(v.boolean(), field.defaultValue)
    case 'image-source':
      return v.optional(imageSourceSchema, field.defaultValue)
    case 'color':
      return v.optional(hexColorSchema, field.defaultValue)
    default:
      return v.optional(v.string(), field.defaultValue)
  }
}
