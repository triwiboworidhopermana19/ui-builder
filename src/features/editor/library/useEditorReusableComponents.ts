import { computed } from 'vue'
import { copyNode, reusableInstanceRoot } from '@ui-builder/core/layout'
import {
  containsReusableInstance,
  detachReusableInstance,
  forEachReusableInstance,
  layerDefaults,
  linkReusableInstance,
  reusableLayerPairs,
  sameLayerDefaults,
} from '@ui-builder/core/reusableComponents'
import type { EditorSession } from '../useEditorSession'
import { useEditorReusableComponentLifecycle } from './useEditorReusableComponentLifecycle'
import { useEditorReusableInstanceActions } from './useEditorReusableInstanceActions'

export function useEditorReusableComponents(session: EditorSession) {
  const {
    project,
    layout,
    mainEdit,
    selectedId,
    selectedNode,
    selectedSharedSection,
    recordChange,
    canvasMessage,
  } = session

  const componentsById = computed(
    () => new Map(project.value.reusableComponents.map((component) => [component.id, component])),
  )

  function reusableForLayer(id?: string) {
    const root = reusableInstanceRoot(layout.value.nodes, id)

    const component =
      root?.reusableComponentId && componentsById.value.get(root.reusableComponentId)

    if (!root || !component) {
      return
    }

    const pairs = reusableLayerPairs(root, component.root)
    const index = pairs?.findIndex(({ instance }) => instance.id === id) ?? -1

    if (!pairs || index < 0) {
      return
    }

    const { template, instance } = pairs[index]

    const defaults = layerDefaults(
      template,
      new Map(pairs.map(({ template, instance }) => [template.id, instance.id])),
    )

    const modified = !sameLayerDefaults(instance, defaults)

    return {
      root,
      component,
      pairs,
      index,
      defaults,
      modified,
      hasOverrides: modified || Boolean(instance.reusableOverrides?.length),
    }
  }

  const selectedReusable = computed(() => reusableForLayer(selectedId.value))

  const canSaveReusable = computed(() =>
    Boolean(
      selectedNode.value &&
      !mainEdit.value &&
      !selectedSharedSection.value &&
      !selectedReusable.value &&
      !containsReusableInstance(selectedNode.value),
    ),
  )

  function projectRoots() {
    return [...project.value.sharedSections, ...project.value.pages.flatMap((page) => page.nodes)]
  }

  function countLinkedCopies(id: string) {
    let count = 0
    forEachReusableInstance(projectRoots(), id, () => count++)

    return count
  }

  const instanceActions = useEditorReusableInstanceActions(session, selectedReusable, projectRoots)

  const componentLifecycle = useEditorReusableComponentLifecycle(
    session,
    componentsById,
    selectedReusable,
    projectRoots,
  )

  function saveReusableComponent(name: string) {
    const node = selectedNode.value

    if (!node || !canSaveReusable.value) {
      return 'Select an independent layer or container.'
    }

    name = name.trim()

    if (!name || name.length > 80) {
      return 'Enter a component name of up to 80 characters.'
    }
    if (
      project.value.reusableComponents.some(
        (component) => component.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      return 'A component already uses that name.'
    }

    const id = crypto.randomUUID()
    const root = copyNode(node, (id) => id)
    root.name = name
    recordChange()
    const component = { id, name, root }
    project.value.reusableComponents.push(component)
    node.name = name
    linkReusableInstance(node, component)
    canvasMessage.value = `${name} saved to Reuse → Components.`
  }

  function removeComponent(id: string) {
    const components = project.value.reusableComponents
    const index = components.findIndex((component) => component.id === id)

    if (mainEdit.value || index < 0) {
      return
    }

    const { name } = components[index]
    recordChange()
    forEachReusableInstance(projectRoots(), id, detachReusableInstance)
    components.splice(index, 1)
    canvasMessage.value = `${name} removed from Reuse. Page copies are now independent.`
  }

  return {
    componentsById,
    reusableForLayer,
    countLinkedCopies,
    selectedReusable,
    canSaveReusable,
    saveReusableComponent,
    removeComponent,
    ...instanceActions,
    ...componentLifecycle,
  }
}
