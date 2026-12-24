import * as v from 'valibot'
import type { ExtensionRegistry } from '../components/extensions.ts'
import { groupIdSchema } from '../layout/layout-schema.ts'
import {
  copyNode,
  remapLayerSearchTargets,
  validateLayout,
  type LayoutNode,
} from '../layout/layout.ts'
import { readLayerStyle } from '../appearance/layer-style.ts'
import { displayNameSchema, objectInputSchema } from '../validation.ts'

export interface ReusableComponent {
  id: string
  name: string
  root: LayoutNode
}

export type LayerPair = { instance: LayoutNode; template: LayoutNode }

export function reusableLayerPairs(instance: LayoutNode, template: LayoutNode) {
  const pairs: LayerPair[] = []

  function collect(instance: LayoutNode, template: LayoutNode): boolean {
    if (
      instance.type !== template.type ||
      (instance.reusableLayerId !== undefined && instance.reusableLayerId !== template.id)
    ) {
      return false
    }

    pairs.push({ instance, template })

    if (instance.type !== 'container' || template.type !== 'container') {
      return true
    }

    return (
      instance.children.length === template.children.length &&
      instance.children.every((child, index) => collect(child, template.children[index]))
    )
  }

  return collect(instance, template) ? pairs : undefined
}

export function containsReusableInstance(node: LayoutNode): boolean {
  return (
    Boolean(node.reusableComponentId || node.reusableLayerId || node.reusableOverrides?.length) ||
    (node.type === 'container' && node.children.some(containsReusableInstance))
  )
}

const reusableComponentShape = v.pipe(
  objectInputSchema,
  v.object({
    id: groupIdSchema,
    name: displayNameSchema,
    root: v.unknown(),
  }),
)

export function createReusableComponentsSchema(
  extensions?: ExtensionRegistry,
  decodeLayout = validateLayout,
) {
  const reusableComponentSchema = v.pipe(
    reusableComponentShape,
    v.rawTransform(({ dataset, addIssue, NEVER }): ReusableComponent => {
      const { id, name, root: savedRoot } = dataset.value

      const root = decodeLayout({ version: 1, nodes: [savedRoot] }, false, extensions)?.nodes[0]

      if (root && !containsReusableInstance(root)) {
        return { id, name, root }
      }

      addIssue({ message: 'A reusable component requires a valid layer tree without instances.' })
      return NEVER
    }),
  )

  return v.pipe(
    v.array(reusableComponentSchema),
    v.check(
      (components) => new Set(components.map(({ id }) => id)).size === components.length,
      'Reusable component IDs must be unique.',
    ),
  )
}

export const reusableComponentsSchema = createReusableComponentsSchema()

export function readReusableComponents(value: unknown): ReusableComponent[] | undefined {
  const result = v.safeParse(reusableComponentsSchema, value, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function restoreReusableInstances(
  nodes: LayoutNode[],
  components: ReadonlyMap<string, ReusableComponent>,
): boolean {
  return nodes.every((node) => {
    if (node.reusableComponentId) {
      const component = components.get(node.reusableComponentId)
      const pairs = component && reusableLayerPairs(node, component.root)

      if (!pairs || pairs.slice(1).some(({ instance }) => instance.reusableComponentId)) {
        return false
      }

      // Earlier project exports stored the same tree without layer IDs.
      for (const { instance, template } of pairs) {
        instance.reusableLayerId = template.id
      }

      return true
    }

    return (
      !node.reusableLayerId &&
      !node.reusableOverrides?.length &&
      (node.type !== 'container' || restoreReusableInstances(node.children, components))
    )
  })
}

export function linkReusableInstance(instance: LayoutNode, component: ReusableComponent) {
  const pairs = reusableLayerPairs(instance, component.root)!
  instance.reusableComponentId = component.id

  for (const { instance, template } of pairs) {
    instance.reusableLayerId = template.id
  }
}

export function detachReusableInstance(node: LayoutNode) {
  delete node.reusableComponentId
  delete node.reusableLayerId
  delete node.reusableOverrides

  if (node.type === 'container') {
    node.children.forEach(detachReusableInstance)
  }
}

export function createReusableInstance(component: ReusableComponent, createId: () => string) {
  const ids = new Map<string, string>()
  const instance = copyNode(component.root, (original) => {
    const id = createId()
    ids.set(original, id)
    return id
  })

  remapLayerSearchTargets([instance], ids)
  linkReusableInstance(instance, component)

  return instance
}

export function forEachReusableInstance(
  roots: LayoutNode[],
  componentId: string,
  visit: (node: LayoutNode) => void,
) {
  const visited = new Set<LayoutNode>()

  function walk(node: LayoutNode) {
    if (visited.has(node)) {
      return
    }

    visited.add(node)

    if (node.reusableComponentId === componentId) {
      visit(node)
    } else if (node.type === 'container') {
      node.children.forEach(walk)
    }
  }

  roots.forEach(walk)
}

export function rebuildReusableInstance(
  root: LayoutNode,
  component: ReusableComponent,
  nextRoot: LayoutNode,
  createId: () => string,
) {
  const before = reusableLayerPairs(root, component.root)

  if (!before) {
    return
  }

  const previous = new Map(before.map((pair) => [pair.template.id, pair]))
  const oldIds = new Map(before.map(({ template, instance }) => [template.id, instance.id]))

  const newIds = new Map<string, string>()
  const rebuilt = copyNode(nextRoot, (id) => {
    const instanceId = oldIds.get(id) ?? createId()
    newIds.set(id, instanceId)
    return instanceId
  })

  remapLayerSearchTargets([rebuilt], newIds)
  linkReusableInstance(rebuilt, { ...component, root: nextRoot })

  for (const { instance, template } of reusableLayerPairs(rebuilt, nextRoot)!) {
    const existing = previous.get(template.id)

    if (!existing || existing.instance.type !== instance.type) {
      continue
    }

    const next = layerDefaults(template, newIds)
    const prior = layerDefaults(existing.template, oldIds)
    const local = layerDefaults(existing.instance, new Map())

    const { defaults, overrides } = mergeLayerDefaults(
      local,
      next,
      prior,
      existing.instance.reusableOverrides,
    )

    Object.assign(instance, defaults, { reusableOverrides: overrides })
  }

  return rebuilt
}

type LayerDefaults = Pick<LayoutNode, 'name' | 'props' | 'style'>

export function layerDefaults(
  node: LayerDefaults,
  targets: ReadonlyMap<string, string>,
): LayerDefaults {
  const props = { ...node.props }

  if (props.searchTarget) {
    props.searchTarget = targets.get(props.searchTarget) ?? props.searchTarget
  }

  return { props, name: node.name, style: node.style && readLayerStyle(node.style) }
}

function sameValue(first: unknown, second: unknown) {
  return JSON.stringify(first) === JSON.stringify(second)
}

export function sameLayerDefaults(first: LayerDefaults, second: LayerDefaults) {
  const keys = new Set([...Object.keys(first.props), ...Object.keys(second.props)])

  return (
    first.name === second.name &&
    sameValue(first.style, second.style) &&
    [...keys].every((key) => sameValue(first.props[key], second.props[key]))
  )
}

export function applyLayerDefaults(
  node: LayoutNode,
  next: LayerDefaults,
  previous?: LayerDefaults,
) {
  if (!previous) {
    Object.assign(node, next)
    delete node.reusableOverrides
    return
  }

  const { defaults, overrides } = mergeLayerDefaults(node, next, previous, node.reusableOverrides)

  Object.assign(node, defaults, { reusableOverrides: overrides })
}

function mergeLayerDefaults(
  local: LayerDefaults,
  next: LayerDefaults,
  previous: LayerDefaults,
  existingOverrides: string[] = [],
) {
  const overrides = new Set(existingOverrides)

  function mergeValue<Value>(key: string, local: Value, next: Value, previous: Value): Value {
    if (!overrides.has(key) && sameValue(local, previous)) {
      return next
    }

    overrides.add(key)
    return local
  }

  function mergeFields<T extends object>(path: string, local?: T, next?: T, previous?: T): T {
    const keys = new Set([
      ...Object.keys(local ?? {}),
      ...Object.keys(next ?? {}),
      ...Object.keys(previous ?? {}),
    ])
    const fields = Object.fromEntries(
      [...keys].flatMap((key) => {
        const property = key as keyof T
        const value = mergeValue(
          `${path}.${key}`,
          local?.[property],
          next?.[property],
          previous?.[property],
        )
        return value === undefined ? [] : [[key, value]]
      }),
    )
    return fields as T
  }

  const name = mergeValue('name', local.name, next.name, previous.name)
  const props = mergeFields('props', local.props, next.props, previous.props)
  const style = readLayerStyle({
    base: mergeFields('style.base', local.style?.base, next.style?.base, previous.style?.base),
    mobile: mergeFields(
      'style.mobile',
      local.style?.mobile,
      next.style?.mobile,
      previous.style?.mobile,
    ),
    wide: mergeFields('style.wide', local.style?.wide, next.style?.wide, previous.style?.wide),
  })

  const defaults: LayerDefaults = {
    name,
    props,
    style: style && Object.keys(style).length ? style : undefined,
  }

  return { defaults, overrides: overrides.size ? [...overrides] : undefined }
}
