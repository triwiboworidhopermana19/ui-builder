import type { ButtonAction } from '../navigation/page-actions.ts'

const toneOptions = [
  { value: 'neutral', label: 'Neutral' },
  { value: 'info', label: 'Info' },
  { value: 'success', label: 'Success' },
  { value: 'warning', label: 'Warning' },
] as const

export const selectOptions = {
  tone: toneOptions,
  align: [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' },
  ],
  size: [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
  ],
  headingLevel: [
    { value: 'h1', label: 'H1 · Page title' },
    { value: 'h2', label: 'H2 · Section' },
    { value: 'h3', label: 'H3 · Subsection' },
    { value: 'h4', label: 'H4' },
    { value: 'h5', label: 'H5' },
    { value: 'h6', label: 'H6' },
  ],
  mobileHeadingSize: [
    { value: 'inherit', label: 'Same as Size' },
    { value: '20px', label: '20 px' },
    { value: '24px', label: '24 px' },
    { value: '30px', label: '30 px' },
    { value: '36px', label: '36 px' },
  ],
  textStyle: [
    { value: 'normal', label: 'Normal' },
    { value: 'muted', label: 'Muted' },
  ],
  buttonStyle: [
    { value: 'primary', label: 'Primary' },
    { value: 'secondary', label: 'Secondary' },
    { value: 'outline', label: 'Outline' },
    { value: 'text', label: 'Text link' },
    { value: 'tile', label: 'Photo or icon tile' },
  ],
  cardStyle: [
    { value: 'elevated', label: 'Elevated' },
    { value: 'outline', label: 'Outline' },
    { value: 'filled', label: 'Filled' },
  ],
  quoteStyle: [
    { value: 'standard', label: 'Standard' },
    { value: 'testimonial', label: 'Testimonial card' },
    { value: 'bare', label: 'Quote only' },
  ],
  imageRatio: [
    { value: 'auto', label: 'Original' },
    { value: 'wide', label: 'Wide · 16:9' },
    { value: 'square', label: 'Square · 1:1' },
    { value: 'portrait', label: 'Portrait · 3:4' },
    { value: 'gallery', label: 'Gallery · 8:9' },
    { value: 'landscape', label: 'Landscape · 5:4' },
  ],
  imageFit: [
    { value: 'cover', label: 'Fill frame' },
    { value: 'contain', label: 'Show entire image' },
  ],
  listStyle: [
    { value: 'bullets', label: 'Bullets' },
    { value: 'numbers', label: 'Numbers' },
  ],
  dividerStyle: [
    { value: 'solid', label: 'Solid' },
    { value: 'dashed', label: 'Dashed' },
  ],
  contactLanguage: [
    { value: 'en', label: 'English' },
    { value: 'id', label: 'Bahasa Indonesia' },
  ],
} as const

type FieldChoices = readonly { value: string; label: string }[]
type BuiltInSelectOptions = typeof selectOptions
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Feature packages declare their choice sets here.
export interface FeatureSelectOptions {}
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Feature packages declare their block fields here.
export interface FeatureBlockProps {}

interface ChoiceSets extends BuiltInSelectOptions, FeatureSelectOptions {}

export type SelectKey = keyof ChoiceSets
export type Choice<Key extends SelectKey> = ChoiceSets[Key] extends FieldChoices
  ? ChoiceSets[Key][number]['value']
  : never

export type BlockTone = Choice<'tone'>

export type BlockProps = {
  text: string
  action?: ButtonAction
  buttonIcon?: string
  searchTarget?: string
  searchDelay?: number
  description?: string
  imageSource?: string
  imageAlt?: string
  quoteDetail?: string
  sectionTarget?: string
  fullWidth?: boolean
  initiallyOpen?: boolean
  transparentImage?: boolean
} & FeatureBlockProps & { [Key in SelectKey]?: Choice<Key> }

export const propertySections = ['Content', 'Appearance', 'Behavior'] as const
export type PropertySection = (typeof propertySections)[number]

export type TextField<Key extends keyof BlockProps> = {
  key: Key
  label: string
  section: 'Content'
  control: 'text' | 'textarea'
  defaultValue: string
}

export type SelectField = {
  key: string
  label: string
  section: PropertySection
  control: 'select'
  options: readonly { value: string; label: string }[]
  defaultValue: string
}

export type ToggleField = {
  key: string
  label: string
  section: PropertySection
  control: 'toggle'
  defaultValue: boolean
}

export type ImageSourceField = {
  key: 'imageSource'
  label: string
  section: 'Content'
  control: 'image-source'
  defaultValue: string
}

export type IconField<Key extends 'text' | 'buttonIcon'> = {
  key: Key
  label: string
  section: 'Content'
  control: 'icon'
  defaultValue: string
}

export type ColorField = {
  key: string
  label: string
  section: 'Appearance'
  control: 'color'
  defaultValue: string
}

export type ExtraField =
  | TextField<keyof BlockProps>
  | SelectField
  | ToggleField
  | ImageSourceField
  | IconField<'buttonIcon'>
  | ColorField

export type ComponentField = TextField<'text'> | IconField<'text'> | ExtraField

export function text(
  defaultValue: string,
  label = 'Text',
  control: TextField<'text'>['control'] = 'text',
): TextField<'text'> {
  return { key: 'text', label, section: 'Content', control, defaultValue }
}

export function description(defaultValue: string, label = 'Description'): TextField<'description'> {
  return { key: 'description', label, section: 'Content', control: 'textarea', defaultValue }
}

export function createSelectField<Choices extends Readonly<Record<string, FieldChoices>>>(
  choices: Choices,
) {
  return <Key extends keyof Choices & string>(
    key: Key,
    label: string,
    defaultValue: Choices[Key][number]['value'],
    section: PropertySection = 'Appearance',
  ): SelectField => {
    return { key, label, section, control: 'select', defaultValue, options: choices[key] }
  }
}

export const select = createSelectField(selectOptions)

export function toggle(
  key: ToggleField['key'],
  label: string,
  section: PropertySection,
): ToggleField {
  return { key, label, section, control: 'toggle', defaultValue: false }
}

export const librarySampleImage = '/library/coastal-trail.webp'
export const librarySampleImageAlt = 'A boardwalk through coastal grasses above a blue cove'

// eslint-disable-next-line no-control-regex -- Image URLs reject control characters and backslashes.
const invalidImageSourceCharacters = /[\\\u0000-\u001f\u007f]/

export function normalizeImageSource(value: string): string | undefined {
  const source = value.trim()

  if (!source) {
    return ''
  }

  if (invalidImageSourceCharacters.test(source)) {
    return
  }

  if (source.startsWith('/')) {
    return source.startsWith('//') ? undefined : source
  }

  if (!/^https?:\/\//i.test(source)) {
    return
  }

  try {
    const url = new URL(source)

    if (url.hostname && !url.username && !url.password) {
      return source
    }
  } catch {
    return
  }
}
