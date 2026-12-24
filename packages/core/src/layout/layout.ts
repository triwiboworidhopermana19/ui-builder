import { readLayerStyle } from '../appearance/layer-style.ts'
import type { ExtensionRegistry } from '../components/extensions.ts'
import {
  parseLayoutDocumentJson,
  type LayoutProfile,
  validateLayoutDocument,
  validateLayoutNodes,
} from './layout-validation.ts'
import type { DropTarget, LayoutDocument, LayoutNode } from './layout-types.ts'

export type {
  BlockTemplateNode,
  ContainerNode,
  DropTarget,
  LayoutDocument,
  LayoutNode,
} from './layout-types.ts'
export { normalizeLayerName, validateLayoutNodes, type LayoutProfile } from './layout-validation.ts'
export { flattenLayoutNodes, layerImageSources } from './layout-tree.ts'

interface NodeLocation {
  node: LayoutNode
  siblings: LayoutNode[]
  index: number
  parentId?: string
}

export function validateLayout(
  value: unknown,
  expandComposites = true,
  extensions?: ExtensionRegistry,
  profile?: LayoutProfile,
): LayoutDocument | undefined {
  const validated = validateLayoutDocument(value, extensions, profile)

  if (validated && expandComposites && profile?.expand) {
    return profile.expand(validated.layout, validated.ids, extensions)
  }

  return validated?.layout
}

export function parseLayoutJson(
  json: string,
  extensions?: ExtensionRegistry,
  profile?: LayoutProfile,
): LayoutDocument | undefined {
  const document = parseLayoutDocumentJson(json)

  if (!document.success) {
    return
  }

  try {
    const ids = new Set<string>()
    const nodes = validateLayoutNodes(document.output.nodes, ids, extensions, profile)

    if (!nodes) {
      return
    }

    const layout = { version: 1 as const, nodes }
    return profile?.expand?.(layout, ids, extensions) ?? layout
  } catch {
    return undefined
  }
}

export function copyNode(node: LayoutNode, getId: (id: string) => string): LayoutNode {
  const id = getId(node.id)
  const style = node.style ? readLayerStyle(node.style) : undefined

  return node.type === 'container'
    ? {
        ...node,
        id,
        style,
        props: { ...node.props },
        children: node.children.map((child) => copyNode(child, getId)),
      }
    : { ...node, id, style, props: { ...node.props } }
}

export function snapshotLayout(layout: LayoutDocument, selectedId: string | undefined) {
  const nodes = layout.nodes.map((node) => copyNode(node, (id) => id))

  return { layout: { ...layout, nodes }, selectedId }
}

export function findLayoutNode(
  nodes: LayoutNode[],
  id: string,
  parentId?: string,
): NodeLocation | undefined {
  for (const [index, node] of nodes.entries()) {
    if (node.id === id) {
      return { node, siblings: nodes, index, parentId }
    }

    if (node.type === 'container') {
      const match = findLayoutNode(node.children, id, node.id)

      if (match) {
        return match
      }
    }
  }
}

export function getLayoutChildren(nodes: LayoutNode[], parentId?: string) {
  if (parentId === undefined) {
    return nodes
  }

  const parent = findLayoutNode(nodes, parentId)?.node

  if (parent?.type === 'container') {
    return parent.children
  }
}

export function reusableInstanceRoot(nodes: LayoutNode[], id?: string): LayoutNode | undefined {
  while (id) {
    const location = findLayoutNode(nodes, id)

    if (location?.node.reusableComponentId) {
      return location.node
    }

    id = location?.parentId
  }
}

export function removeLayoutNode(nodes: LayoutNode[], id: string) {
  const location = findLayoutNode(nodes, id)

  if (!location) {
    return
  }

  location.siblings.splice(location.index, 1)
  return location
}

export function duplicateLayoutNode(nodes: LayoutNode[], id: string, createId: () => string) {
  const location = findLayoutNode(nodes, id)

  if (!location) {
    return
  }

  const mapping = new Map<string, string>()
  const node = copyNode(location.node, (id) => {
    const newId = createId()
    mapping.set(id, newId)
    return newId
  })

  if (!node.reusableComponentId) {
    const group = location.node.duplicateGroupId ?? node.id
    location.node.duplicateGroupId = group
    node.duplicateGroupId = group
  }

  remapLayerSearchTargets([node], mapping)

  location.siblings.splice(location.index + 1, 0, node)

  return node
}

export function remapLayerSearchTargets(
  nodes: LayoutNode[],
  ids: ReadonlyMap<string, string>,
  exclude: LayoutNode[] = [],
) {
  for (const node of nodes) {
    if (exclude.includes(node)) {
      continue
    }

    const target = node.props.searchTarget && ids.get(node.props.searchTarget)

    if (target) {
      node.props.searchTarget = target
    }

    if (node.type === 'container') {
      remapLayerSearchTargets(node.children, ids, exclude)
    }
  }
}

// The insertion index is measured before removing the source from its sibling list.
function resolveLayoutMove(nodes: LayoutNode[], id: string, target: DropTarget) {
  const source = findLayoutNode(nodes, id)
  const destination = getLayoutChildren(nodes, target.parentId)

  if (!source || !destination || !Number.isInteger(target.index)) {
    return
  }
  if (target.index < 0 || target.index > destination.length) {
    return
  }

  if (
    reusableInstanceRoot(nodes, source.parentId) ||
    reusableInstanceRoot(nodes, target.parentId)
  ) {
    return
  }

  if (
    target.parentId !== undefined &&
    (id === target.parentId ||
      (source.node.type === 'container' && findLayoutNode(source.node.children, target.parentId)))
  ) {
    return
  }

  const sameList = source.siblings === destination
  const index = sameList && target.index > source.index ? target.index - 1 : target.index

  if (sameList && index === source.index) {
    return
  }

  return { source, destination, index }
}

export function canMoveLayoutNode(nodes: LayoutNode[], id: string, target: DropTarget) {
  return resolveLayoutMove(nodes, id, target) !== undefined
}

export function moveLayoutNode(nodes: LayoutNode[], id: string, target: DropTarget) {
  const move = resolveLayoutMove(nodes, id, target)

  if (!move) {
    return
  }

  const { source, destination, index } = move

  source.siblings.splice(source.index, 1)
  destination.splice(index, 0, source.node)

  return { node: source.node, siblings: destination, index, parentId: target.parentId }
}
