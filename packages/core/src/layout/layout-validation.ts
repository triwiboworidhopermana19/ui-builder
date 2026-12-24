import * as v from 'valibot'
import {
  isComponentKey,
  readBlockProps,
  type BlockProps,
  type ComponentKey,
} from '../components/component-definitions.ts'
import { isExtensionComponentKey, type ExtensionRegistry } from '../components/extensions.ts'
import { readContainerStyle } from '../appearance/container-style.ts'
import { readLayerStyle } from '../appearance/layer-style.ts'
import { layoutDocumentSchema, layoutNodeSchema } from './layout-schema.ts'
import type { LayoutDocument, LayoutNode } from './layout-types.ts'
import { objectInputSchema } from '../validation.ts'

const layoutSchema = v.pipe(objectInputSchema, layoutDocumentSchema)

const layoutJsonSchema = v.pipe(v.string(), v.parseJson(), layoutSchema)

export interface LayoutProfile {
  readLayerProps(
    type: string,
    props: Record<string, unknown>,
    extensions?: ExtensionRegistry,
  ):
    | {
        type: ComponentKey
        props: BlockProps & Record<string, unknown>
      }
    | undefined
  readContainerStyle: typeof readContainerStyle
  expand?: (
    layout: LayoutDocument,
    ids: Set<string>,
    extensions?: ExtensionRegistry,
  ) => LayoutDocument
}

const basicLayout: LayoutProfile = {
  readLayerProps(type, props, extensions) {
    if (!isComponentKey(type) && !isExtensionComponentKey(type)) {
      return
    }

    const parsed = readBlockProps(type, props, extensions)

    if (parsed) {
      return { type, props: parsed }
    }
  },
  readContainerStyle,
}

export function normalizeLayerName(name: string): string | undefined {
  return name.trim() || undefined
}

export function validateLayoutDocument(
  value: unknown,
  extensions?: ExtensionRegistry,
  profile = basicLayout,
) {
  const document = v.safeParse(layoutSchema, value, { abortEarly: true })

  if (document.success) {
    return restoreLayoutNodesWithIds(document.output.nodes, extensions, profile)
  }
}

export function parseLayoutDocumentJson(json: string) {
  return v.safeParse(layoutJsonSchema, json, { abortEarly: true })
}

export function validateLayoutNodes(
  items: unknown[],
  ids: Set<string>,
  extensions?: ExtensionRegistry,
  profile = basicLayout,
): LayoutNode[] | undefined {
  const nodes: LayoutNode[] = []

  for (const item of items) {
    const node = validateLayoutNode(item, ids, profile, extensions)

    if (!node) {
      return
    }

    nodes.push(node)
  }

  return nodes
}

function restoreLayoutNodesWithIds(
  items: unknown[],
  extensions: ExtensionRegistry | undefined,
  profile: LayoutProfile,
) {
  const ids = new Set<string>()
  const nodes = validateLayoutNodes(items, ids, extensions, profile)

  if (nodes) {
    return { layout: { version: 1 as const, nodes }, ids }
  }
}

function validateLayoutNode(
  item: unknown,
  ids: Set<string>,
  profile: LayoutProfile,
  extensions?: ExtensionRegistry,
): LayoutNode | undefined {
  const layer = v.safeParse(layoutNodeSchema, item, { abortEarly: true })

  if (!layer.success || ids.has(layer.output.id)) {
    return
  }

  const {
    id,
    type: savedType,
    name,
    duplicateGroupId,
    props,
    children,
    style,
    reusableComponentId,
    reusableLayerId,
    reusableOverrides,
  } = layer.output

  const decoded = profile.readLayerProps(savedType, props, extensions)

  if (!decoded) {
    return
  }

  const { type, props: blockProps } = decoded

  const layerStyle = style === undefined ? undefined : readLayerStyle(style)

  if (style !== undefined && !layerStyle) {
    return
  }

  ids.add(id)

  const identity = {
    id,
    name: normalizeLayerName(name ?? ''),
    duplicateGroupId,
    style: layerStyle,
    reusableComponentId,
    reusableLayerId,
    reusableOverrides: reusableOverrides?.length ? [...new Set(reusableOverrides)] : undefined,
  }

  if (type !== 'container') {
    return children === undefined ? { ...identity, type, props: blockProps } : undefined
  }

  if (!children) {
    return
  }

  const validatedChildren = validateLayoutNodes(children, ids, extensions, profile)

  const containerStyle = profile.readContainerStyle(props)

  if (!validatedChildren || !containerStyle) {
    return
  }

  return {
    ...identity,
    type,
    props: { ...blockProps, ...containerStyle },
    children: validatedChildren,
  }
}
