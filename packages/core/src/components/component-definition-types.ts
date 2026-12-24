import type { ExtraField, IconField, TextField } from './component-field-metadata.ts'

export const componentCategories = ['Essentials', 'Content', 'Media', 'Feedback'] as const

export type ComponentCategory = (typeof componentCategories)[number]

export type ComponentDefinition = {
  label: string
  category: string
  fields: readonly [TextField<'text'> | IconField<'text'>, ...ExtraField[]]
}
