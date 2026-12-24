import { mobileStackMaxWidth } from '@ui-builder/core/containerStyle'
import {
  getLayerAppearanceForScope,
  layerRenderStyles,
  type LayerStyleScope,
} from '@ui-builder/core/layerStyle'
import type { LayoutNode } from '@ui-builder/core/layout'

export type Attribute = string | number | boolean

export interface ElementNode {
  tag: string
  attrs: Record<string, Attribute>
  children: MarkupNode[]
  component?: string
}

export type MarkupNode = ElementNode | string

const interactionAttributes = [
  'data-back',
  'data-bag-count',
  'data-catalog',
  'data-carousel',
  'data-cart-add',
  'data-cart-buy',
  'data-cart-checkout',
  'data-cart-items',
  'data-cart-total',
  'data-chart',
  'data-countdown',
  'data-contact-form',
  'data-demo-checkout',
  'data-dashboard',
  'data-drawer-toggle',
  'data-mobile-navigation',
  'data-navigation-disclosure',
  'data-product-page',
  'data-product-reviews',
  'data-search',
  'data-section-link',
  'data-sort-column',
  'data-record-sort',
  'data-table-status-filter',
  'data-clear-table-filters',
  'data-open-record-details',
]

export function hasInteractions(node: MarkupNode): boolean {
  return (
    typeof node !== 'string' &&
    (interactionAttributes.some((attribute) => Object.hasOwn(node.attrs, attribute)) ||
      node.children.some(hasInteractions))
  )
}

export function element(
  tag: string,
  attrs: Record<string, Attribute | undefined> = {},
  ...children: (MarkupNode | undefined | false)[]
): ElementNode {
  return {
    tag,
    attrs: Object.fromEntries(
      Object.entries(attrs).filter((entry): entry is [string, Attribute] => entry[1] !== undefined),
    ),
    children: children.filter(
      (child): child is MarkupNode => child !== undefined && child !== false,
    ),
  }
}

export const voidTags = new Set(['img', 'input', 'hr', 'br', 'meta', 'link'])

export function attributes(attrs: Record<string, Attribute>) {
  return Object.entries(attrs)
    .map(([key, value]) => {
      if (value === false) {
        return ''
      }
      if (value === true) {
        return ` ${key}`
      }

      return ` ${key}="${escapeText(String(value))}"`
    })
    .join('')
}

export function escapeText(value: string) {
  return value.replace(
    /[&<>"'{}]/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
        '{': '&#123;',
        '}': '&#125;',
      })[character]!,
  )
}

export function jsLiteral(value: unknown) {
  return JSON.stringify(value).replace(
    /[<>{}\u2028\u2029]/g,
    (character) => '\\u' + character.charCodeAt(0).toString(16).padStart(4, '0'),
  )
}

export function styleDeclarations(styles: Record<string, unknown>, indent = '') {
  return Object.entries(styles)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(
      ([key, value]) =>
        `${indent}${key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())}:${indent ? ' ' : ''}${String(value)};`,
    )
    .join(indent ? '\n' : '')
}

export class ExportStyles {
  private readonly rules = new Map<string, string>()
  private declare(base: string, mobile: string, wide: string) {
    if (!base && !mobile && !wide) {
      return ''
    }

    const key = JSON.stringify([base, mobile, wide])
    const existing = this.rules.get(key)

    if (existing) {
      return existing
    }

    const name = `layer-${this.rules.size + 1}`
    this.rules.set(key, name)

    return name
  }
  layer(node: LayoutNode) {
    const render = (scope: LayerStyleScope) => {
      const { alignment, ...appearance } = getLayerAppearanceForScope(node.style, scope)

      const styles = layerRenderStyles(
        { alignment, ...appearance },
        true,
        node.type === 'container',
      )

      const base: Record<string, unknown> = {
        ...styles.box,
        ...styles.component,
        ...styles.surface,
        ...styles.custom,
      }
      // Keep the surface fill on the exported element, which has no editor wrapper.
      if (appearance.fill) {
        base.backgroundColor = appearance.fill
      }
      if (alignment) {
        base.alignSelf = alignment
      }

      const defaults: Record<string, string | number> = {
        width: 'auto',
        maxWidth: 'none',
        minHeight: '0',
        alignSelf: 'auto',
        justifySelf: 'auto',
        margin: '0',
        opacity: 1,
        '--layer-opacity': 1,
        animationName: 'none',
        animationDuration: '0s',
        animationDelay: '0s',
      }

      return { base, defaults }
    }

    const base = render('base').base

    const overrides = (scope: 'mobile' | 'wide') => {
      const end = render(scope)

      const changed = Object.fromEntries(
        Object.keys({ ...base, ...end.base })
          .filter((key) => base[key] !== end.base[key])
          .map((key) => [key, end.base[key] ?? end.defaults[key] ?? 'revert-layer']),
      )

      return styleDeclarations(changed, '    ')
    }

    return this.declare(styleDeclarations(base, '  '), overrides('mobile'), overrides('wide'))
  }
  toString() {
    return [...this.rules]
      .map(([key, name]) => {
        const [base, mobile, wide] = JSON.parse(key) as string[]

        return (
          (base ? `.${name} {\n${base}\n}\n` : '') +
          (mobile
            ? `@media (max-width: ${mobileStackMaxWidth}px) {\n  .${name} {\n${mobile}\n  }\n}\n`
            : '') +
          (wide
            ? `@media (min-width: ${mobileStackMaxWidth + 1}px) {\n  .${name} {\n${wide}\n  }\n}\n`
            : '')
        )
      })
      .join('')
  }
}
