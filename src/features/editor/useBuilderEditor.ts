import { computed } from 'vue'
import { readBlockProps, type ComponentKey } from '@ui-builder/project-preset/componentDefinitions'
import { defaultContainerStyle } from '@ui-builder/project-preset/containerStyle'
import {
  duplicateLayoutNode,
  getLayoutChildren,
  moveLayoutNode,
  removeLayoutNode,
  reusableInstanceRoot,
  type DropTarget,
  type LayoutNode,
} from '@ui-builder/core/layout'
import {
  blockTemplates,
  createBlock,
  createLayoutElement,
  type LibraryItem,
} from '@ui-builder/project-preset/library'
import { createReusableInstance } from '@ui-builder/core/reusableComponents'
import { editorExtensions } from './builder-extensions'
import { componentRegistry } from './component-registry'
import { createEditorPropertyCommands } from './inspector/editor-property-commands'
import { useEditorCatalog } from './catalog/useEditorCatalog'
import { useEditorPages } from './pages/useEditorPages'
import { useEditorReusableComponents } from './library/useEditorReusableComponents'
import type { BuilderProject } from '@ui-builder/project-preset'
import { useEditorSession } from './useEditorSession'

export function useBuilderEditor(initialProject?: BuilderProject, initialPageId?: string) {
  const session = useEditorSession(initialProject, initialPageId)
  const { unlinkCatalogProduct, ...catalog } = useEditorCatalog(session)
  const { componentsById, ...reusable } = useEditorReusableComponents(session)
  const { canMoveAcrossSharedSections, ...pages } = useEditorPages(session)

  const {
    project,
    layout,
    mainEdit,
    selectedId,
    selectedNode,
    selectedSharedSection,
    canvasMessage,
    selectPage,
    replaceLayout,
    snapshot,
    recordChange,
    endTextEdit,
    applyHistory,
    canUndo,
    canRedo,
  } = session

  const { selectedProductFields } = catalog
  const { selectedReusable } = reusable

  const propertyCommands = createEditorPropertyCommands({
    session,
    isCatalogField: (key) =>
      Boolean(selectedProductFields.value && key in selectedProductFields.value),
    unlinkCatalogProduct,
  })

  function createComponent(type: ComponentKey): LayoutNode | undefined {
    const props = readBlockProps(
      type,
      {
        text: componentRegistry[type].fields[0].defaultValue,
        bareData: type === 'chart' || type === 'dataTable' ? true : undefined,
      },
      editorExtensions,
    )

    if (!props) {
      return
    }

    const id = crypto.randomUUID()

    return type === 'container'
      ? { id, type, props: { ...props, ...defaultContainerStyle }, children: [] }
      : { id, type, props }
  }

  function createLibraryLayer(item: LibraryItem) {
    if (item.kind === 'component') {
      return { node: createComponent(item.key), label: componentRegistry[item.key].label }
    }
    if (item.kind === 'block') {
      return {
        node: createBlock(item.key, () => crypto.randomUUID()),
        label: blockTemplates[item.key].label,
      }
    }
    if (item.kind === 'layout') {
      return createLayoutElement(item.key, () => crypto.randomUUID())
    }

    const component = componentsById.value.get(item.key)

    if (!component) {
      return
    }

    return {
      node: createReusableInstance(component, () => crypto.randomUUID()),
      label: component.name,
    }
  }

  function applyDocumentChange<T>(change: () => T | undefined) {
    const before = snapshot()
    const result = change()

    if (result === undefined) {
      return
    }

    recordChange(before)

    return result
  }

  function selectNode(id?: string) {
    selectedId.value = id
  }

  const canChangeSelectedStructure = computed(() => {
    const node = selectedNode.value

    if (!node || (mainEdit.value && layout.value.nodes.includes(node))) {
      return false
    }

    return !selectedReusable.value || selectedReusable.value.root === node
  })

  function selectedEditableLayer(action: 'removing' | 'duplicating') {
    if (canChangeSelectedStructure.value) {
      return selectedNode.value
    }

    if (selectedReusable.value && selectedReusable.value.root !== selectedNode.value) {
      canvasMessage.value = `Detach this instance before ${action} its layers.`
    }
  }

  function insertLibraryItem(item: LibraryItem, target?: DropTarget) {
    target ??= { index: layout.value.nodes.length }

    if (mainEdit.value) {
      if (item.kind === 'reusable') {
        return
      }
      if (target.parentId === undefined) {
        const root = layout.value.nodes[0]
        if (root.type !== 'container') {
          canvasMessage.value = 'Only container components can contain additional layers.'

          return
        }

        target = { parentId: root.id, index: root.children.length }
      }
    }
    if (reusableInstanceRoot(layout.value.nodes, target.parentId)) {
      canvasMessage.value = 'Detach this instance before adding layers inside it.'

      return
    }

    const children = getLayoutChildren(layout.value.nodes, target.parentId)

    if (
      !children ||
      !Number.isInteger(target.index) ||
      target.index < 0 ||
      target.index > children.length
    ) {
      return
    }

    const layer = createLibraryLayer(item)

    if (!layer?.node) {
      return
    }

    const { node, label } = layer
    applyDocumentChange(() => {
      children.splice(target.index, 0, node)

      return true
    })
    selectedId.value = node.id
    canvasMessage.value = `${label} added at position ${target.index + 1}.`

    return true
  }

  function deleteSelectedComponent() {
    const node = selectedEditableLayer('removing')

    if (!node) {
      return
    }

    const sharedRoot = selectedSharedSection.value === node
    const removed = applyDocumentChange(() => removeLayoutNode(layout.value.nodes, node.id))

    if (!removed) {
      return
    }

    const { siblings, index, parentId } = removed
    selectedId.value = (siblings[index] ?? siblings[index - 1])?.id ?? parentId
    canvasMessage.value = sharedRoot
      ? 'Section removed from this page.'
      : `${componentRegistry[node.type].label} deleted.`

    return true
  }

  function duplicateSelectedComponent() {
    const node = selectedEditableLayer('duplicating')

    if (!node) {
      return
    }

    const duplicate = applyDocumentChange(() =>
      duplicateLayoutNode(layout.value.nodes, node.id, () => crypto.randomUUID()),
    )

    if (!duplicate) {
      return
    }

    selectedId.value = duplicate.id
    canvasMessage.value = `${componentRegistry[duplicate.type].label} duplicated.`

    return true
  }

  function moveComponent(id: string, target: DropTarget) {
    if (mainEdit.value && (target.parentId === undefined || layout.value.nodes[0].id === id)) {
      return
    }
    if (!canMoveAcrossSharedSections(id, target.parentId)) {
      return
    }

    const moved = applyDocumentChange(() => moveLayoutNode(layout.value.nodes, id, target))

    if (!moved) {
      return
    }

    const label = componentRegistry[moved.node.type].label
    canvasMessage.value = `${label} moved to position ${moved.index + 1} of ${moved.siblings.length}.`
  }

  return {
    project,
    layout,
    mainEdit,
    selectedId,
    selectNode,
    selectedNode,
    selectedSharedSection,
    canvasMessage,
    selectPage,
    replaceLayout,
    endTextEdit,
    applyHistory,
    canUndo,
    canRedo,
    canChangeSelectedStructure,
    catalog,
    reusable,
    pages,
    ...propertyCommands,
    insertLibraryItem,
    deleteSelectedComponent,
    duplicateSelectedComponent,
    moveComponent,
  }
}
