import { jsLiteral, type Attribute, type ElementNode, type MarkupNode } from './markup.ts'
import { nameAllocator, pascalCase } from './names.ts'

export type BindingValue = Attribute | null

type Slot = {
  name: string
  defaultValue: BindingValue
  types: Set<string>
}

export type ComponentFamily = {
  name: string
  variants: Map<string, Variant>
  bindingNames: Set<string>
}

export type Variant = {
  family: ComponentFamily
  index: number
  root: ElementNode
  values: Map<string, BindingValue>
  bindings: Map<string, Slot>
}

export type Instance = { variant: Variant; values: Map<string, BindingValue> }

export function componentOverrides({ variant, values }: Instance) {
  const overrides: Record<string, BindingValue> = {}

  for (const [key, { name, defaultValue }] of variant.bindings) {
    const value = values.get(key) ?? null

    if (value !== defaultValue) {
      overrides[name] = value
    }
  }

  return overrides
}

export const textNames: Record<string, string> = {
  a: 'label',
  button: 'label',
  label: 'label',
  summary: 'label',
  h1: 'title',
  h2: 'title',
  h3: 'title',
  h4: 'title',
  h5: 'title',
  h6: 'title',
}

export const activePathSlot = '*activePath'

const specialNames: Record<string, string> = {
  class: 'className',
  key: 'elementKey',
  ref: 'elementRef',
  style: 'styleText',
}

const enumeratedAttributes = new Set([
  'aria-current',
  'aria-expanded',
  'aria-pressed',
  'aria-hidden',
  'aria-checked',
  'aria-sort',
  'aria-live',
  'dir',
  'loading',
])

function pageLink(node: ElementNode) {
  const { href } = node.attrs

  if (
    Object.hasOwn(node.attrs, 'data-page-link') &&
    typeof href === 'string' &&
    href.startsWith('#/')
  ) {
    return href
  }
}

function shape(node: MarkupNode): unknown {
  return typeof node === 'string'
    ? null
    : [node.tag, node.component ?? null, node.children.map(shape)]
}

function readValues(node: ElementNode) {
  const values = new Map<string, BindingValue>()

  function walk(node: MarkupNode, path: string, tag: string) {
    if (typeof node === 'string') {
      values.set(path + '#' + (textNames[tag] ?? 'text'), node)

      return
    }

    const link = pageLink(node)

    if (link && node.attrs['aria-current'] === 'page') {
      values.set(activePathSlot, link)
    }

    for (const [name, value] of Object.entries(node.attrs)) {
      if (link && (name === 'aria-current' || name === 'data-current-page')) {
        continue
      }
      if (value !== false) {
        values.set(path + '#' + name, value)
      }
    }

    node.children.forEach((child, index) => walk(child, path + index + '.', node.tag))
  }

  walk(node, '', node.tag)

  return values
}

function createBindingSlot(
  attribute: string,
  defaultValue: BindingValue,
  usedNames: Set<string>,
): Slot {
  const title = pascalCase(attribute)

  const base = Object.hasOwn(specialNames, attribute)
    ? specialNames[attribute]
    : title.charAt(0).toLowerCase() + title.slice(1)

  let name = base

  for (let number = 2; usedNames.has(name); number++) {
    name = base + number
  }

  usedNames.add(name)

  return { name, defaultValue, types: new Set() }
}

function recordDifferences(variant: Variant, values: Map<string, BindingValue>) {
  for (const key of new Set([
    ...variant.values.keys(),
    ...values.keys(),
    ...variant.bindings.keys(),
  ])) {
    const initial = variant.values.get(key) ?? null
    const current = values.get(key) ?? null
    let slot = variant.bindings.get(key)

    if (!slot && current === initial) {
      continue
    }

    const attribute = key.slice(key.indexOf('#') + 1)
    if (!slot) {
      slot = createBindingSlot(attribute, initial, variant.family.bindingNames)
      variant.bindings.set(key, slot)
    }

    for (const value of [initial, current]) {
      if (value === null) {
        slot.types.add('null')
      } else if (typeof value === 'string' && enumeratedAttributes.has(attribute)) {
        slot.types.add(jsLiteral(value))
      } else {
        slot.types.add(typeof value)
      }
    }
  }
}

export function analyzeComponents(
  pages: readonly ElementNode[],
  componentLabel: (id: string) => string,
) {
  const components = new Map<string, ComponentFamily>()
  const instances = new WeakMap<ElementNode, Instance>()
  const allocateName = nameAllocator()

  function collect(node: MarkupNode) {
    if (typeof node === 'string') {
      return
    }

    if (node.component) {
      let family = components.get(node.component)
      if (!family) {
        family = {
          name: allocateName(componentLabel(node.component)),
          variants: new Map(),
          bindingNames: new Set(['variant']),
        }
        components.set(node.component, family)
      }

      const key = JSON.stringify(shape(node))
      const values = readValues(node)
      let variant = family.variants.get(key)
      if (!variant) {
        variant = {
          family,
          index: family.variants.size,
          root: node,
          values,
          bindings: new Map(),
        }
        family.variants.set(key, variant)
      } else {
        recordDifferences(variant, values)
      }

      instances.set(node, { variant, values })
    }

    node.children.forEach(collect)
  }

  pages.forEach(collect)

  return { components, instances }
}
