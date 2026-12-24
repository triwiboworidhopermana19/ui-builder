import { shallowRef, watch } from 'vue'
import type { DropTarget, LayoutNode } from '@ui-builder/core/layout'
import type { LibraryItem } from '@ui-builder/project-preset/library'
import { getCanvasDropIndex, type CanvasDropFlow } from './canvas-drop-index'

interface CanvasDragInputs {
  nodes: LayoutNode[]
  draggedLibraryItem?: LibraryItem
  editingMain?: boolean
}

interface CanvasDropActions {
  insert(item: LibraryItem, target: DropTarget): void
  move(id: string, target: DropTarget): void
}

function eventElement(target: EventTarget | null) {
  // Canvas elements belong to the iframe's DOM.
  return target && 'closest' in target ? (target as Element) : undefined
}

function findDropList(event: DragEvent) {
  return (
    eventElement(event.target)?.closest<HTMLElement>('[data-drop-list]') ??
    eventElement(event.currentTarget)?.querySelector<HTMLElement>(
      ':scope > .canvas-list-wrap > [data-drop-list]',
    )
  )
}

function dropFlow(list: HTMLElement): CanvasDropFlow {
  const flow = list.dataset.dropList

  return flow === 'grid' || flow === 'horizontal' ? flow : 'vertical'
}

export function useCanvasDragDrop(inputs: Readonly<CanvasDragInputs>, actions: CanvasDropActions) {
  const draggedId = shallowRef<string>()
  const dropTarget = shallowRef<DropTarget>()

  function startDrag(event: DragEvent) {
    const grip = eventElement(event.target)?.closest<HTMLElement>('[data-drag-node]')
    const id = grip?.dataset.dragNode

    if (!id || !event.dataTransfer) {
      return
    }

    draggedId.value = id
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('application/x-ui-builder-node', id)
  }

  function resolveDropTarget(event: DragEvent): DropTarget | undefined {
    const list = findDropList(event)

    if (!list || list.closest('[data-reusable-instance]')) {
      return
    }

    const parentId = list.dataset.parentId
    if (inputs.editingMain && parentId === undefined) {
      const root = inputs.nodes[0]
      if (inputs.draggedLibraryItem && root?.type === 'container') {
        return { parentId: root.id, index: root.children.length }
      }

      return
    }

    const id = draggedId.value

    if (id && list.closest(`[data-node-id="${CSS.escape(id)}"]`)) {
      return
    }

    const bounds = [...list.children]
      .filter((layer) => layer.hasAttribute('data-node-id'))
      .map((layer) => layer.getBoundingClientRect())

    const index = getCanvasDropIndex(
      bounds,
      dropFlow(list),
      event,
      Number(list.dataset.slideIndex ?? 0),
    )

    return { parentId, index }
  }

  function showDropTarget(event: DragEvent) {
    const item = inputs.draggedLibraryItem

    if (!item && !draggedId.value) {
      return
    }

    const target = resolveDropTarget(event)

    if (
      target?.parentId !== dropTarget.value?.parentId ||
      target?.index !== dropTarget.value?.index
    ) {
      dropTarget.value = target
    }
    if (!target) {
      return
    }

    event.preventDefault()

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = item ? 'copy' : 'move'
    }
  }

  function leaveCanvas(event: DragEvent) {
    const next = eventElement(event.relatedTarget)

    if (!next || !eventElement(event.currentTarget)?.contains(next)) {
      dropTarget.value = undefined
    }
  }

  function finishDrag() {
    draggedId.value = undefined
    dropTarget.value = undefined
  }

  function dropComponent(event: DragEvent) {
    const item = inputs.draggedLibraryItem
    const id = draggedId.value

    if (!item && !id) {
      return
    }

    const target = resolveDropTarget(event)
    finishDrag()

    if (!target) {
      return
    }

    event.preventDefault()

    if (item) {
      actions.insert(item, target)
    } else if (id) {
      actions.move(id, target)
    }
  }

  watch(() => inputs.nodes, finishDrag)
  watch(
    () => inputs.draggedLibraryItem,
    () => {
      dropTarget.value = undefined
    },
  )

  return {
    draggedId,
    dropTarget,
    startDrag,
    showDropTarget,
    leaveCanvas,
    finishDrag,
    dropComponent,
  }
}
