import { canMoveLayoutNode, findLayoutNode, type DropTarget, type LayoutNode } from './layout.ts'

export interface LayerDropMarker {
  rowId: string
  placement: 'before' | 'inside' | 'after'
}

export interface LayerDrop {
  marker: LayerDropMarker
  target: DropTarget
}

export function getLayerDropTarget(
  nodes: LayoutNode[],
  draggedId: string,
  rowId: string,
  rowFraction: number,
): LayerDrop | undefined {
  if (!Number.isFinite(rowFraction)) {
    return
  }

  const row = findLayoutNode(nodes, rowId)

  if (!row) {
    return
  }

  const { node, index, parentId } = row
  const edge = node.type === 'container' ? 1 / 3 : 1 / 2
  const inside = node.type === 'container' && rowFraction >= edge && rowFraction <= 1 - edge

  let placement: LayerDropMarker['placement']
  let target: DropTarget

  if (inside) {
    placement = 'inside'
    target = { parentId: rowId, index: node.children.length }
  } else if (rowFraction < edge) {
    placement = 'before'
    target = { parentId, index }
  } else {
    placement = 'after'
    target = { parentId, index: index + 1 }
  }

  if (!canMoveLayoutNode(nodes, draggedId, target)) {
    return
  }

  return { marker: { rowId, placement }, target }
}
