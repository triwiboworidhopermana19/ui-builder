import { copyNode, remapLayerSearchTargets, type LayoutNode } from '@ui-builder/core/layout'
import type { BuilderPage, SharedSection } from '@ui-builder/project-preset'

function copyLayer(layer: LayoutNode, ids: Map<string, string>) {
  return copyNode(layer, (original) => {
    const id = crypto.randomUUID()
    ids.set(original, id)

    return id
  })
}

export function duplicatePageNodes(
  page: BuilderPage,
  pageId: string,
  sharedSections: SharedSection[],
) {
  const ids = new Map<string, string>()
  const shared = new Set<LayoutNode>(sharedSections)
  const nodes = page.nodes.map((node) => (shared.has(node) ? node : copyLayer(node, ids)))

  remapLayerSearchTargets(nodes, ids, sharedSections)
  remapPageTargets(nodes, page, pageId, ids, shared)

  return nodes
}

function remapPageTargets(
  nodes: LayoutNode[],
  source: BuilderPage,
  duplicateId: string,
  ids: Map<string, string>,
  shared: Set<LayoutNode>,
) {
  for (const layer of nodes) {
    if (shared.has(layer)) {
      continue
    }

    const action = layer.props.action
    if (action?.kind === 'page' && action.target === source.id) {
      const filter = action.filter
      layer.props.action = filter
        ? {
            ...action,
            target: duplicateId,
            filter: { ...filter, target: ids.get(filter.target) ?? filter.target },
          }
        : { ...action, target: duplicateId }
    } else if (
      (action?.kind === 'openBag' || action?.kind === 'checkout') &&
      action.target === source.id
    ) {
      layer.props.action = { ...action, target: duplicateId }
    }

    if (layer.type === 'container') {
      remapPageTargets(layer.children, source, duplicateId, ids, shared)
    }
  }
}
