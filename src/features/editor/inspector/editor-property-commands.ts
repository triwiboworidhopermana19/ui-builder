import { readBlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { editorExtensions, type EditorField } from '../builder-extensions'
import { componentRegistry } from '../component-registry'
import { readContainerStyle, type ContainerStyle } from '@ui-builder/project-preset/containerStyle'
import {
  readLayerStyle,
  type LayerAppearance,
  type LayerStyleScope,
} from '@ui-builder/core/layerStyle'
import {
  findLayoutNode,
  normalizeLayerName,
  reusableInstanceRoot,
  type LayoutNode,
} from '@ui-builder/core/layout'
import { readButtonAction } from '@ui-builder/project-preset/pageActions'
import type { RepairPageDestination } from '../export/project-checks'
import type { EditorSession } from '../useEditorSession'

type PropertyCommandOptions = {
  session: EditorSession
  isCatalogField: (key: EditorField['key']) => boolean
  unlinkCatalogProduct: (node: Extract<LayoutNode, { type: 'container' }>) => void
}

export function createEditorPropertyCommands({
  session,
  isCatalogField,
  unlinkCatalogProduct,
}: PropertyCommandOptions) {
  const { layout, selectedId, selectedNode, recordChange, recordFieldChange, canvasMessage } =
    session

  function updateSelectedField(key: EditorField['key'], value: string | boolean) {
    updateSelectedFields({ [key]: value })
  }

  function updateSelectedFields(changes: Record<string, string | boolean>) {
    const node = selectedNode.value
    const keys = Object.keys(changes)

    if (!node || keys.some(isCatalogField)) {
      return
    }

    const next = readBlockProps(node.type, { ...node.props, ...changes }, editorExtensions)

    if (!next || keys.every((key) => node.props[key] === next[key])) {
      return
    }

    const [key] = keys
    const field =
      keys.length === 1
        ? componentRegistry[node.type].fields.find((entry) => entry.key === key)
        : undefined
    const editsText = field?.control === 'text' || field?.control === 'textarea'
    recordFieldChange(node.id, key, editsText)
    Object.assign(node.props, next)
  }

  function updateContainerStyle(changes: Partial<ContainerStyle>, targetId = selectedId.value) {
    const node = targetId ? findLayoutNode(layout.value.nodes, targetId)?.node : undefined

    if (node?.type !== 'container') {
      return
    }

    const next = readContainerStyle({ ...node.props, ...changes })

    if (!next) {
      return
    }
    if (
      node.props.catalogProductId &&
      next.layout !== 'product' &&
      reusableInstanceRoot(layout.value.nodes, node.id)
    ) {
      return
    }

    const unchanged = Object.entries(next).every(
      ([key, value]) => node.props[key as keyof ContainerStyle] === value,
    )

    if (unchanged) {
      return
    }

    recordChange()

    if (node.props.catalogProductId && next.layout !== 'product') {
      unlinkCatalogProduct(node)
    }

    Object.assign(node.props, next)
  }

  function updateLayerStyle(scope: LayerStyleScope, changes: LayerAppearance | undefined) {
    const node = selectedNode.value

    if (!node) {
      return
    }

    const appearance = changes && { ...node.style?.[scope], ...changes }
    const next = readLayerStyle({ ...node.style, [scope]: appearance })

    if (!next || JSON.stringify(next) === JSON.stringify(node.style ?? {})) {
      return
    }

    recordChange()
    node.style = Object.keys(next).length ? next : undefined
  }

  function renameSelectedLayer(value: string) {
    const node = selectedNode.value
    const name = normalizeLayerName(value)

    if (!node || node.name === name) {
      return
    }

    recordChange()
    node.name = name
    canvasMessage.value = name ? `Layer renamed to ${name}.` : 'Layer name reset.'
  }

  function updateInteraction(
    changes: Pick<Partial<LayoutNode['props']>, 'action' | 'searchDelay' | 'searchTarget'>,
    node = selectedNode.value,
  ) {
    if (!node) {
      return
    }

    const next = readBlockProps(node.type, { ...node.props, ...changes }, editorExtensions)

    if (!next || ('action' in changes && changes.action && !readButtonAction(changes.action))) {
      return
    }

    const editedFields = Object.keys(changes) as (keyof typeof changes)[]

    const unchanged = editedFields.every(
      (key) => JSON.stringify(node.props[key]) === JSON.stringify(next[key]),
    )

    if (unchanged) {
      return
    }

    recordChange()

    for (const key of editedFields) {
      if (next[key] === undefined) {
        delete node.props[key]
      }
    }

    Object.assign(node.props, next)

    return true
  }

  const repairPageDestination: RepairPageDestination = (issue, pageId) => {
    if (session.mainEdit.value || issue.kind !== 'navigation' || issue.code !== 'page-target') {
      return false
    }

    const { pages } = session.project.value

    if (!pages.some(({ id }) => id === pageId)) {
      return false
    }

    const page = pages.find(({ id }) => id === issue.pageId)
    const node = page && findLayoutNode(page.nodes, issue.layerId)?.node
    const action = node?.props.action

    if (
      node?.type !== 'button' ||
      action?.kind !== 'page' ||
      action.target !== issue.target ||
      pages.some(({ id }) => id === action.target)
    ) {
      return false
    }

    return updateInteraction({ action: { ...action, target: pageId } }, node) === true
  }

  return {
    updateSelectedField,
    updateSelectedFields,
    updateContainerStyle,
    updateLayerStyle,
    renameSelectedLayer,
    updateInteraction,
    repairPageDestination,
  }
}
