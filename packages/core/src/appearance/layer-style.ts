import * as v from 'valibot'
import { maxContainerSpacing, mobileStackMaxWidth } from './container-style.ts'
import { parseCustomCss } from './custom-css.ts'
import {
  hexColorSchema,
  numberBetween,
  objectInputSchema,
  removeUndefinedEntries,
} from '../validation.ts'

export const layerAlignments = ['stretch', 'start', 'center', 'end'] as const

const motionNames = { fade: 'layer-fade', rise: 'layer-rise', scale: 'layer-scale' } as const

export const maxLayerPixels = 4096
export const maxGradientStops = 4
export const maxMotionTime = 5000

export interface LayerWidth {
  value: number
  unit: 'px' | '%'
}

export interface GradientStop {
  color: string
  position: number
}

export interface LayerGradient {
  angle: number
  stops: GradientStop[]
}

export interface LayerMotion {
  preset: keyof typeof motionNames
  duration: number
  delay: number
}

export const spacingEdges = ['top', 'right', 'bottom', 'left'] as const
export type LayerSpacing = Record<(typeof spacingEdges)[number], number>

export const layerFontWeights = [400, 500, 600, 700, 800] as const

export const layerTextAlignments = ['left', 'center', 'right'] as const

export const layerTextWrapOptions = ['wrap', 'ellipsis'] as const
const textWrapStyles = {
  default: {},
  wrap: { whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip' },
  ellipsis: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
} as const

export interface LayerAppearance {
  width?: LayerWidth | null
  height?: number | null
  alignment?: (typeof layerAlignments)[number]
  opacity?: number
  margin?: LayerSpacing | null
  padding?: LayerSpacing | null
  rowGap?: number
  fontSize?: number | null
  fontWeight?: (typeof layerFontWeights)[number] | null
  textAlign?: (typeof layerTextAlignments)[number] | null
  textWrap?: (typeof layerTextWrapOptions)[number]
  textColor?: string | null
  fill?: string | null
  customCss?: string
  gradient?: LayerGradient | null
  motion?: LayerMotion | null
}

export const layerStyleScopes = ['base', 'mobile', 'wide'] as const
export type LayerStyleScope = (typeof layerStyleScopes)[number]
export type LayerStyle = Partial<Record<LayerStyleScope, LayerAppearance>>

const widthSchema = v.pipe(
  objectInputSchema,
  v.variant('unit', [
    v.object({ unit: v.literal('px'), value: numberBetween(1, maxLayerPixels) }),
    v.object({ unit: v.literal('%'), value: numberBetween(1, 100) }),
  ]),
)

const percentageSchema = numberBetween(0, 100)

const gradientStopSchema = v.pipe(
  objectInputSchema,
  v.object({ color: hexColorSchema, position: percentageSchema }),
)

const gradientSchema = v.pipe(
  objectInputSchema,
  v.object({
    angle: numberBetween(0, 360),
    stops: v.pipe(v.array(gradientStopSchema), v.minLength(2), v.maxLength(maxGradientStops)),
  }),
)

const motionSchema = v.pipe(
  objectInputSchema,
  v.object({
    preset: v.picklist(Object.keys(motionNames) as LayerMotion['preset'][]),
    duration: numberBetween(100, maxMotionTime),
    delay: numberBetween(0, maxMotionTime),
  }),
)

const spacingAmountSchema = numberBetween(0, maxLayerPixels)

const spacingSchema = v.pipe(
  objectInputSchema,
  v.object({
    top: spacingAmountSchema,
    right: spacingAmountSchema,
    bottom: spacingAmountSchema,
    left: spacingAmountSchema,
  }),
)

const appearanceSchema = v.pipe(
  objectInputSchema,
  v.object({
    width: v.optional(v.nullable(widthSchema)),
    height: v.optional(v.nullable(numberBetween(1, maxLayerPixels))),
    alignment: v.optional(v.picklist(layerAlignments)),
    opacity: v.optional(percentageSchema),
    gradient: v.optional(v.nullable(gradientSchema)),
    motion: v.optional(v.nullable(motionSchema)),
    margin: v.optional(v.nullable(spacingSchema)),
    padding: v.optional(v.nullable(spacingSchema)),
    rowGap: v.optional(numberBetween(0, maxContainerSpacing)),
    fontSize: v.optional(v.nullable(numberBetween(1, 256))),
    fontWeight: v.optional(v.nullable(v.picklist(layerFontWeights))),
    textAlign: v.optional(v.nullable(v.picklist(layerTextAlignments))),
    textWrap: v.optional(v.picklist(layerTextWrapOptions)),
    textColor: v.optional(v.nullable(hexColorSchema)),
    fill: v.optional(v.nullable(hexColorSchema)),
    customCss: v.optional(
      v.pipe(
        v.string(),
        v.check((css) => !parseCustomCss(css).error),
      ),
    ),
  }),
  v.transform(removeUndefinedEntries),
)

const layerStyleSchema = v.pipe(
  objectInputSchema,
  v.object({
    base: v.optional(appearanceSchema),
    mobile: v.optional(appearanceSchema),
    wide: v.optional(appearanceSchema),
  }),
)

export function isGradientColor(value: unknown): value is string {
  return v.is(hexColorSchema, value)
}

export function gradientCss({ angle, stops }: LayerGradient) {
  const ordered = [...stops].sort((a, b) => a.position - b.position)
  return `linear-gradient(${angle}deg, ${ordered.map(({ color, position }) => `${color} ${position}%`).join(', ')})`
}

export function readLayerStyle(value: unknown): LayerStyle | undefined {
  const result = v.safeParse(layerStyleSchema, value, { abortEarly: true })

  if (!result.success) {
    return
  }

  const style: LayerStyle = {}

  for (const scope of layerStyleScopes) {
    const appearance = result.output[scope]

    if (appearance && Object.keys(appearance).length) {
      style[scope] = appearance
    }
  }

  return style
}

export function getLayerAppearance(
  style: LayerStyle | undefined,
  viewportWidth: number,
): LayerAppearance {
  return getLayerAppearanceForScope(style, viewportWidth > mobileStackMaxWidth ? 'wide' : 'mobile')
}

export function getLayerAppearanceForScope(
  style: LayerStyle | undefined,
  scope: LayerStyleScope,
): LayerAppearance {
  return scope === 'base' ? (style?.base ?? {}) : { ...style?.base, ...style?.[scope] }
}

function spacingCss(spacing: LayerSpacing | null | undefined) {
  return spacing ? spacingEdges.map((edge) => `${spacing[edge]}px`).join(' ') : undefined
}

function relativeLuminance(color: string) {
  const channels = [1, 3, 5].map((offset) => {
    const srgb = Number.parseInt(color.slice(offset, offset + 2), 16) / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

export function fillContrast(appearance: LayerAppearance) {
  const colors =
    appearance.gradient?.stops.map((stop) => stop.color) ??
    (appearance.fill ? [appearance.fill] : [])

  if (!colors.length) {
    return
  }

  const luminance = colors.map(relativeLuminance)

  const darkText = (Math.min(...luminance) + 0.05) / 0.05
  const lightText = 1.05 / (Math.max(...luminance) + 0.05)

  return darkText >= lightText
    ? { color: '#000000', colorScheme: 'light' }
    : { color: '#ffffff', colorScheme: 'dark' }
}

export function pageRowsWithFooter(layerCount: number) {
  const contentRows = layerCount > 1 ? `repeat(${layerCount - 1}, auto) ` : ''
  return `${contentRows}minmax(min-content, 1fr)`
}

function layerAnimationCss(motion: LayerMotion | null | undefined) {
  return {
    animationName: motion ? motionNames[motion.preset] : undefined,
    animationDuration: motion ? `${motion.duration}ms` : undefined,
    animationDelay: motion ? `${motion.delay}ms` : undefined,
  }
}

export function layerRenderStyles(
  appearance: LayerAppearance,
  animate: boolean,
  contrastOnFill = false,
) {
  const {
    width,
    height,
    alignment,
    opacity,
    gradient,
    motion,
    margin,
    padding,
    rowGap,
    fontSize,
    fontWeight,
    textAlign,
    textWrap,
    textColor,
    fill,
    customCss,
  } = appearance

  const declarations = customCss ? parseCustomCss(customCss).entries : undefined

  const minHeight = height ? `${height}px` : undefined

  const backgroundImage = gradient ? gradientCss(gradient) : undefined
  const contrast = contrastOnFill && !textColor ? fillContrast(appearance) : undefined

  return {
    box: {
      width: width ? `${width.value}${width.unit}` : undefined,
      maxWidth: width ? '100%' : undefined,
      justifySelf: alignment,
      margin: spacingCss(margin),
    },
    surface: {
      minHeight,
      opacity: opacity === undefined ? undefined : opacity / 100,
      '--layer-opacity': opacity === undefined ? undefined : opacity / 100,
      backgroundImage,
      backgroundColor: fill ?? undefined,
      padding: spacingCss(padding),
      borderRadius: gradient || fill ? '0.5rem' : undefined,
      ...layerAnimationCss(animate ? motion : undefined),
    },
    custom: declarations ? Object.fromEntries(declarations) : undefined,
    component: {
      minHeight,
      '--layer-row-gap': rowGap === undefined ? undefined : `${rowGap}px`,
      ...(gradient || fill ? { backgroundColor: 'transparent' } : {}),
      fontSize: fontSize ? `${fontSize}px` : undefined,
      fontWeight: fontWeight ?? undefined,
      textAlign: textAlign ?? undefined,
      ...textWrapStyles[textWrap ?? 'default'],
      color: textColor ?? contrast?.color,
      colorScheme: contrast?.colorScheme,
    },
  }
}
