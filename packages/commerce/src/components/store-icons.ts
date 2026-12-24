import { inlineIconPaths } from '@ui-builder/core/navigationIcons'
import lucideNames from './lucide-names.json' with { type: 'json' }

export const defaultStoreIcon = 'storefront'

export const storeIconNames = [...lucideNames, 'product', 'mark']
const knownNames = new Set(storeIconNames)

const aliases = new Map([
  ['building-2', 'building-complex'],
  ['store', defaultStoreIcon],
  ['circle-help', 'circle-question-mark'],
  ['help-circle', 'circle-question-mark'],
  ['badge-help', 'badge-question-mark'],
])

export const inlineStoreIconPaths = { mark: inlineIconPaths.mark, product: inlineIconPaths.bag }

export function resolveStoreIcon(value: string): string {
  return aliases.get(value) ?? (knownNames.has(value) ? value : defaultStoreIcon)
}

export function inlineStoreIconPath(name: string) {
  return name === 'mark' || name === 'product' ? inlineStoreIconPaths[name] : undefined
}

export function storeIconAttributes(inline: boolean) {
  return {
    viewBox: inline ? '0 0 20 20' : '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': inline ? 1.5 : 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    class: 'storefront-icon',
  } as const
}

export function storeIconLabel(name: string): string {
  if (name === defaultStoreIcon) {
    return 'Store'
  }

  if (name === 'product') {
    return 'Compact bag'
  }

  if (name === 'mark') {
    return 'Square mark'
  }

  return name.charAt(0).toUpperCase() + name.slice(1).replaceAll('-', ' ')
}
