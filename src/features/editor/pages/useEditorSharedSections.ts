import { computed } from 'vue'
import { copyNode, findLayoutNode, remapLayerSearchTargets } from '@ui-builder/core/layout'
import { hasLayerConflict, sharedSectionFor } from '@ui-builder/project-preset'
import type { EditorSession } from '../useEditorSession'

type SharedSectionSession = Pick<
  EditorSession,
  | 'project'
  | 'layout'
  | 'mainEdit'
  | 'selectedId'
  | 'selectedNode'
  | 'selectedSharedSection'
  | 'recordChange'
  | 'canvasMessage'
>

export function useEditorSharedSections({
  project,
  layout,
  mainEdit,
  selectedId,
  selectedNode,
  selectedSharedSection,
  recordChange,
  canvasMessage,
}: SharedSectionSession) {
  const canShareSelection = computed(
    () =>
      selectedNode.value?.type === 'container' &&
      !mainEdit.value &&
      layout.value.nodes.includes(selectedNode.value) &&
      !selectedNode.value.reusableComponentId &&
      !selectedSharedSection.value,
  )

  function shareSelection() {
    const node = selectedNode.value

    if (!canShareSelection.value || node?.type !== 'container') {
      return
    }
    if (hasLayerConflict(project.value.sharedSections, node)) {
      canvasMessage.value = 'Duplicate the section before sharing it to give its layers unique IDs.'

      return
    }

    recordChange()
    project.value.sharedSections.push(node)
    canvasMessage.value = 'Section shared. Add it to other pages from Reuse → Page sections.'
  }

  function addSharedSection(id: string) {
    if (mainEdit.value) {
      return
    }

    const section = project.value.sharedSections.find((item) => item.id === id)

    if (!section) {
      return
    }

    const nodes = layout.value.nodes
    if (!nodes.includes(section)) {
      if (hasLayerConflict(nodes, section)) {
        canvasMessage.value = 'A layer on this page conflicts with the shared section.'

        return
      }

      recordChange()

      const landmark = section.props.landmark
      let index = nodes.length

      if (landmark === 'header') {
        index = 0
      } else if (landmark === 'nav') {
        index =
          nodes.findIndex((node) => node.type === 'container' && node.props.landmark === 'header') +
          1
      }

      nodes.splice(index, 0, section)
      canvasMessage.value = 'Section added to this page.'
    }

    selectedId.value = section.id

    return true
  }

  function detachSharedSection() {
    const section = selectedSharedSection.value

    if (!section || selectedNode.value !== section) {
      return
    }

    const nodes = layout.value.nodes
    const index = nodes.indexOf(section)
    const ids = new Map<string, string>()

    const copy = copyNode(section, (original) => {
      const id = crypto.randomUUID()
      ids.set(original, id)

      return id
    })
    recordChange()
    nodes.splice(index, 1, copy)
    remapLayerSearchTargets(nodes, ids, project.value.sharedSections)
    selectedId.value = copy.id
    canvasMessage.value = 'This page now has an independent copy.'
  }

  function canMoveAcrossSharedSections(id: string, parentId?: string) {
    const page = layout.value
    const document = project.value
    const sourceSection = sharedSectionFor(document, page, id)
    if (sourceSection?.id === id && parentId) {
      canvasMessage.value = 'Keep shared sections at the page’s top level.'

      return false
    }

    const targetSection = sharedSectionFor(document, page, parentId)

    if (!targetSection || targetSection === sourceSection) {
      return true
    }

    const moved = findLayoutNode(page.nodes, id)?.node

    if (!moved) {
      return true
    }

    const otherSections = document.sharedSections.filter((section) => section !== sourceSection)

    const pagesUsingTarget = document.pages.filter(
      (other) => other !== page && other.nodes.includes(targetSection),
    )
    if (
      hasLayerConflict(otherSections, moved) ||
      pagesUsingTarget.some((other) => hasLayerConflict(other.nodes, moved))
    ) {
      canvasMessage.value = 'This layer conflicts with a layer on another page using the section.'

      return false
    }

    return true
  }

  return {
    canShareSelection,
    shareSelection,
    addSharedSection,
    detachSharedSection,
    canMoveAcrossSharedSections,
  }
}
