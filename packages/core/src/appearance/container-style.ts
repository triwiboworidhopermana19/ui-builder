import * as v from 'valibot'
import {
  hexColorSchema,
  numberBetween,
  objectInputSchema,
  sectionAnchorSchema,
} from '../validation.ts'

export const containerLayouts = [
  'column',
  'row',
  'split',
  'carousel',
  'sidebar',
  'toolbar',
  'inline',
  'disclosure',
] as const

export const containerLayoutLabels = {
  column: 'Column',
  row: 'Row',
  split: 'Wide and narrow columns',
  carousel: 'Carousel',
  sidebar: 'Sidebar drawer',
  toolbar: 'Toolbar',
  inline: 'Inline group',
  disclosure: 'Expandable content',
} satisfies Record<(typeof containerLayouts)[number], string>

export const containerSurfaces = [
  { value: 'plain', label: 'Plain' },
  { value: 'panel', label: 'Panel' },
  { value: 'accent', label: 'Accent panel' },
  { value: 'highlight', label: 'Highlighted panel' },
] as const

export const inlineOverflowOptions = [
  { value: 'wrap', label: 'Wrap to the next line' },
  { value: 'mobile', label: 'Scroll horizontally on mobile' },
  { value: 'scroll', label: 'Scroll horizontally on all devices' },
] as const

export const carouselColumnOptions = [1, 2, 3, 4, 5, 6] as const
export type CarouselColumns = (typeof carouselColumnOptions)[number]

export function isContainerLayout(value: unknown): value is (typeof containerLayouts)[number] {
  return containerLayouts.some((layout) => layout === value)
}

type BuiltInContainerLayouts = typeof containerLayoutLabels
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Feature packages register their layout names here.
export interface FeatureContainerLayouts {}
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Feature packages register their container fields here.
export interface FeatureContainerStyle {}

interface ContainerLayouts extends BuiltInContainerLayouts, FeatureContainerLayouts {}

export interface ContainerStyle extends FeatureContainerStyle {
  layout: keyof ContainerLayouts
  containerSurface: (typeof containerSurfaces)[number]['value']
  skeleton?: boolean
  stackOnMobile: boolean
  matchRowHeights: boolean
  inlineOverflow?: (typeof inlineOverflowOptions)[number]['value']
  mobileNavigation?: 'inline' | 'drawer'
  carouselColumns: CarouselColumns
  carouselAutoplay: boolean
  darkFooter: boolean
  sectionAnchor: string
  landmark: 'div' | 'section' | 'footer' | 'header' | 'nav'
  initiallyOpen?: boolean
  gap: number
  padding: number
  background: string | null
}

export type ContainerProps = ContainerStyle & { text: string }

export const maxContainerSpacing = 128

export const mobileStackMaxWidth = 640

export const defaultContainerStyle = {
  layout: 'column',
  containerSurface: 'plain',
  stackOnMobile: false,
  matchRowHeights: false,
  carouselColumns: 1,
  carouselAutoplay: false,
  darkFooter: false,
  sectionAnchor: '',
  landmark: 'div',
  gap: 10.4,
  padding: 8,
  background: null,
} satisfies ContainerStyle

const containerSpacingSchema = numberBetween(0, maxContainerSpacing)

export const commonContainerStyleEntries = {
  containerSurface: v.optional(
    v.picklist(containerSurfaces.map(({ value }) => value)),
    defaultContainerStyle.containerSurface,
  ),
  skeleton: v.optional(v.boolean()),
  stackOnMobile: v.optional(v.boolean(), defaultContainerStyle.stackOnMobile),
  matchRowHeights: v.optional(v.boolean(), defaultContainerStyle.matchRowHeights),
  carouselColumns: v.optional(
    v.picklist(carouselColumnOptions),
    defaultContainerStyle.carouselColumns,
  ),
  carouselAutoplay: v.optional(v.boolean(), defaultContainerStyle.carouselAutoplay),
  darkFooter: v.optional(v.boolean(), defaultContainerStyle.darkFooter),
  sectionAnchor: v.optional(sectionAnchorSchema, defaultContainerStyle.sectionAnchor),
  landmark: v.optional(
    v.picklist(['div', 'section', 'footer', 'header', 'nav']),
    defaultContainerStyle.landmark,
  ),
  gap: v.optional(containerSpacingSchema, defaultContainerStyle.gap),
  padding: v.optional(containerSpacingSchema, defaultContainerStyle.padding),
  background: v.optional(v.nullable(hexColorSchema), defaultContainerStyle.background),
  inlineOverflow: v.optional(v.picklist(inlineOverflowOptions.map(({ value }) => value)), 'wrap'),
  mobileNavigation: v.optional(v.picklist(['inline', 'drawer'])),
  initiallyOpen: v.optional(v.boolean(), false),
}

const containerStyleSchema = v.pipe(
  objectInputSchema,
  v.object({
    ...commonContainerStyleEntries,
    layout: v.optional(v.picklist(containerLayouts), defaultContainerStyle.layout),
  }),
)

export function readContainerStyle(props: Record<string, unknown>): ContainerStyle | undefined {
  const result = v.safeParse(containerStyleSchema, props, { abortEarly: true })

  if (!result.success) {
    return
  }

  const { inlineOverflow, mobileNavigation, initiallyOpen, ...commonProps } = result.output

  if (commonProps.layout === 'inline') {
    return commonProps.landmark === 'nav'
      ? { inlineOverflow, mobileNavigation, ...commonProps }
      : { inlineOverflow, ...commonProps }
  }

  if (commonProps.layout === 'disclosure') {
    return { initiallyOpen, ...commonProps }
  }

  return commonProps
}
