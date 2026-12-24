import type { ExportModel } from '@ui-builder/codegen'

const componentNames = [
  'component',
  'slot',
  'template',
  'transition',
  'transitiongroup',
  'keepalive',
  'teleport',
  'suspense',
]

const reservedFileName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i

export function pascalCase(name: string) {
  return (
    name
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .match(/[a-z0-9]+/gi) ?? []
  )
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

export function nameAllocator(initial: readonly string[] = []) {
  const used = new Set([...componentNames, ...initial.map((name) => name.toLowerCase())])

  return (label: string) => {
    const name = pascalCase(label).slice(0, 96) || 'Layer'
    let base = /^[A-Z]/.test(name) ? name : 'Layer' + name

    if (reservedFileName.test(base)) {
      base += 'Layer'
    }

    let candidate = base

    for (let number = 2; used.has(candidate.toLowerCase()); number++) {
      candidate = base + number
    }

    used.add(candidate.toLowerCase())

    return candidate
  }
}

export function componentLabel(component?: ExportModel['components'][string]) {
  const root = component?.root
  if (root?.type === 'container') {
    const { landmark, layout } = root.props

    if (landmark === 'footer') {
      return 'Footer'
    }
    if (landmark === 'nav') {
      return 'Navigation'
    }
    if (layout === 'storeHeader') {
      return 'StorefrontHeader'
    }
    if (landmark === 'header') {
      return 'Header'
    }
  }

  return component?.name || 'Layer'
}
