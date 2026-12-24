import { shallowRef, watch } from 'vue'
import {
  getLayerDropTarget,
  type LayerDrop,
  type LayerDropMarker,
} from '@ui-builder/core/layerDrop'
import type { LayoutNode } from '@ui-builder/core/layout'

interface LayersDragInputs {
  readonly nodes: LayoutNode[]
  readonly fixedRoot?: boolean
}

export function useLayersDragDrop(
  inputs: LayersDragInputs,
  moveLayer: (id: string, drop: LayerDrop) => void,
) {
  const draggedId = shallowRef<string>()
  const dropMarker = shallowRef<LayerDropMarker>()

  function startDrag(event: DragEvent) {
    if (!(event.target instanceof Element) || !event.dataTransfer) {
      return
    }

    const grip = event.target.closest<HTMLElement>('[data-layer-grip]')
    const id = grip?.dataset.layerGrip

    if (!id) {
      return
    }

    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('application/x-ui-builder-layer', id)
    draggedId.value = id
  }

  function resolveDrop(event: DragEvent, id: string) {
    if (!(event.target instanceof Element)) {
      return
    }

    const row = event.target.closest<HTMLElement>('[data-layer-row]')
    const rowId = row?.dataset.layerRow

    if (!row || !rowId) {
      return
    }

    const { top, height } = row.getBoundingClientRect()

    if (height <= 0) {
      return
    }

    const drop = getLayerDropTarget(inputs.nodes, id, rowId, (event.clientY - top) / height)

    if (inputs.fixedRoot && drop?.target.parentId === undefined) {
      return
    }

    return drop
  }

  function showDrop(event: DragEvent) {
    const id = draggedId.value

    if (!id) {
      return
    }

    const drop = resolveDrop(event, id)
    const marker = drop?.marker
    const previous = dropMarker.value

    if (marker?.rowId !== previous?.rowId || marker?.placement !== previous?.placement) {
      dropMarker.value = marker
    }
    if (!drop) {
      return
    }

    event.preventDefault()

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move'
    }
  }

  function leaveLayers(event: DragEvent) {
    const panel = event.currentTarget
    const next = event.relatedTarget

    if (!(panel instanceof Element)) {
      return
    }
    if (!(next instanceof Node) || !panel.contains(next)) {
      dropMarker.value = undefined
    }
  }

  function finishDrag() {
    draggedId.value = undefined
    dropMarker.value = undefined
  }

  function dropLayer(event: DragEvent) {
    const id = draggedId.value

    if (!id) {
      return
    }

    const drop = resolveDrop(event, id)
    finishDrag()

    if (!drop) {
      return
    }

    event.preventDefault()
    moveLayer(id, drop)
  }

  watch(() => inputs.nodes, finishDrag)

  return { draggedId, dropMarker, startDrag, showDrop, leaveLayers, finishDrag, dropLayer }
}
