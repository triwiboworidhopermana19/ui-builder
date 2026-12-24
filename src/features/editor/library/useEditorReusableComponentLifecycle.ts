import { copyNode, type LayoutNode } from '@ui-builder/core/layout'
import {
  forEachReusableInstance,
  rebuildReusableInstance,
  type ReusableComponent,
} from '@ui-builder/core/reusableComponents'
import type { SelectedReusable } from './useEditorReusableInstanceActions'
import type { EditorSession } from '../useEditorSession'

type ComponentIndex = { value: Map<string, ReusableComponent> }

function validateInstanceUpdates(
  projectRoots: () => LayoutNode[],
  component: ReusableComponent,
  nextRoot: LayoutNode,
) {
  const replacements: { current: LayoutNode; next: LayoutNode }[] = []
  let hasInvalidInstance = false

  forEachReusableInstance(projectRoots(), component.id, (current) => {
    const next = rebuildReusableInstance(current, component, nextRoot, () => crypto.randomUUID())

    if (next) {
      replacements.push({ current, next })
    } else {
      hasInvalidInstance = true
    }
  })

  return hasInvalidInstance ? undefined : replacements
}

function applyInstanceUpdates(
  replacements: { current: LayoutNode; next: LayoutNode }[],
  component: ReusableComponent,
  nextRoot: LayoutNode,
) {
  component.root = nextRoot
  replacements.forEach(({ current, next }) => Object.assign(current, next))
}

export function useEditorReusableComponentLifecycle(
  session: Pick<
    EditorSession,
    | 'layout'
    | 'mainEdit'
    | 'selectedId'
    | 'selectedNode'
    | 'endTextEdit'
    | 'recordChange'
    | 'canvasMessage'
  >,
  componentsById: ComponentIndex,
  selectedReusable: { value: SelectedReusable | undefined },
  projectRoots: () => LayoutNode[],
) {
  const { layout, mainEdit, selectedId, endTextEdit, recordChange, canvasMessage } = session

  function editMainComponent(id = selectedReusable.value?.component.id) {
    const component = id ? componentsById.value.get(id) : undefined

    if (!component || mainEdit.value) {
      return
    }

    const selected =
      selectedReusable.value?.component.id === id ? selectedReusable.value : undefined

    const root = copyNode(component.root, (id) => id)
    mainEdit.value = {
      componentId: component.id,
      previousSelection: selectedId.value,
      instanceId: selected?.root.id,
      page: {
        version: 1,
        id: crypto.randomUUID(),
        name: component.name,
        slug: layout.value.slug,
        nodes: [root],
      },
      history: { undo: [], redo: [] },
    }

    selectedId.value = selected?.pairs[selected.index].template.id ?? root.id
    endTextEdit()
    canvasMessage.value = `Editing the main component for ${component.name}.`

    return true
  }

  function closeMainComponent() {
    const edit = mainEdit.value

    if (!edit) {
      return
    }

    mainEdit.value = undefined
    selectedId.value = edit.previousSelection
    endTextEdit()
    canvasMessage.value = ''

    return edit
  }

  function hasMainComponentChanges() {
    const edit = mainEdit.value
    const component = edit && componentsById.value.get(edit.componentId)

    return Boolean(
      edit && component && JSON.stringify(edit.page.nodes[0]) !== JSON.stringify(component.root),
    )
  }

  function saveMainComponent() {
    const edit = mainEdit.value
    const component = edit && componentsById.value.get(edit.componentId)

    if (!edit || !component) {
      return
    }

    const nextRoot = edit.page.nodes[0]
    if (!hasMainComponentChanges()) {
      closeMainComponent()

      return true
    }

    const replacements = validateInstanceUpdates(projectRoots, component, nextRoot)
    if (!replacements) {
      canvasMessage.value =
        'This edit could not be applied because an instance no longer matches its main component.'

      return
    }

    closeMainComponent()
    recordChange()
    applyInstanceUpdates(replacements, component, nextRoot)

    if (edit.previousSelection && !session.selectedNode.value) {
      selectedId.value = edit.instanceId
    }

    canvasMessage.value = `${component.name} updated across its instances.`

    return true
  }

  return { editMainComponent, closeMainComponent, saveMainComponent, hasMainComponentChanges }
}
