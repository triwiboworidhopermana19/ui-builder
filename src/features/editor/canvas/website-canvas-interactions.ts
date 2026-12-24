import { findLayoutNode, type DropTarget, type LayoutNode } from '@ui-builder/core/layout'

const layerSelector = '[data-website-layer]'
const controlSelector = 'a, button, input, select, textarea, summary, label, [contenteditable]'

export function websiteCanvasLayer(target: EventTarget | null) {
  if (target && 'closest' in target) {
    return (target as Element).closest<HTMLElement>(layerSelector)
  }
}

export function selectableWebsiteLayer(event: MouseEvent) {
  if (!event.isTrusted) {
    return
  }

  const layer = websiteCanvasLayer(event.target)

  if (!layer || !(event.target && 'closest' in event.target)) {
    return
  }

  const control = (event.target as Element).closest(controlSelector)
  if (control && !control.hasAttribute('data-website-layer')) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  return layer.dataset.websiteLayer
}

export function websiteLayerSelector(id: string) {
  return `[data-website-layer="${CSS.escape(id)}"]`
}
export function websiteCanvasDropTarget(
  nodes: LayoutNode[],
  event: DragEvent,
): DropTarget | undefined {
  const layer = websiteCanvasLayer(event.target)
  const id = layer?.dataset.websiteLayer

  if (!layer || !id || layer.closest('[data-instance]')) {
    return
  }

  const location = findLayoutNode(nodes, id)
  if (!location) {
    return
  }

  const { node, index, parentId } = location
  if (node.type === 'container') {
    return { parentId: id, index: node.children.length }
  }

  const { top, height } = layer.getBoundingClientRect()
  const after = event.clientY >= top + height / 2

  return { parentId, index: index + Number(after) }
}
