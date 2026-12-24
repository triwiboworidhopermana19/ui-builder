import type { LayoutNode } from '@ui-builder/core/layout'
import {
  applyLayerDefaults,
  detachReusableInstance,
  forEachReusableInstance,
  layerDefaults,
  reusableLayerPairs,
  type LayerPair,
  type ReusableComponent,
} from '@ui-builder/core/reusableComponents'
import type { EditorSession } from '../useEditorSession'

export type SelectedReusable = {
  root: LayoutNode
  component: ReusableComponent
  pairs: LayerPair[]
  index: number
  defaults: ReturnType<typeof layerDefaults>
  modified: boolean
  hasOverrides: boolean
}

export function useEditorReusableInstanceActions(
  session: Pick<EditorSession, 'selectedNode' | 'recordChange' | 'canvasMessage'>,
  selectedReusable: { value: SelectedReusable | undefined },
  projectRoots: () => LayoutNode[],
) {
  const { selectedNode, recordChange, canvasMessage } = session

  function resetReusableLayer() {
    const selected = selectedReusable.value
    const node = selectedNode.value

    if (!selected?.hasOverrides || !node) {
      return
    }

    recordChange()
    applyLayerDefaults(node, selected.defaults)
    canvasMessage.value = 'Layer properties reset to component defaults.'
  }

  function publishReusableLayer() {
    const selected = selectedReusable.value

    if (!selected?.modified || !selectedNode.value) {
      return
    }

    const { index, component, pairs } = selected
    const { template, instance } = pairs[index]

    const next = layerDefaults(
      instance,
      new Map(pairs.map(({ template, instance }) => [instance.id, template.id])),
    )

    recordChange()
    forEachReusableInstance(projectRoots(), component.id, (root) => {
      const layers = reusableLayerPairs(root, component.root)

      if (!layers) {
        return
      }

      const targets = new Map(layers.map(({ template, instance }) => [template.id, instance.id]))
      const previous = layerDefaults(template, targets)
      const nextLayer = layerDefaults(next, targets)
      const target = layers[index].instance
      applyLayerDefaults(target, nextLayer, target === instance ? undefined : previous)
    })

    applyLayerDefaults(template, next)
    canvasMessage.value = 'Component defaults updated. Instance overrides were kept.'
  }

  function detachReusableComponent() {
    const selected = selectedReusable.value

    if (!selected) {
      return
    }

    recordChange()
    detachReusableInstance(selected.root)
    canvasMessage.value = 'Component copy unlinked. You can edit its layers independently.'
  }

  return { resetReusableLayer, publishReusableLayer, detachReusableComponent }
}
