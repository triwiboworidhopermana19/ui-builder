import type { BlockProps, ComponentKey } from '../components/component-definitions.ts'
import type { ContainerProps } from '../appearance/container-style.ts'
import type { LayerStyle } from '../appearance/layer-style.ts'

interface LayoutNodeBase {
  id: string
  name?: string
  duplicateGroupId?: string
  reusableComponentId?: string
  reusableLayerId?: string
  reusableOverrides?: string[]
  props: BlockProps & Record<string, unknown>
  style?: LayerStyle
}

export interface ContainerNode extends LayoutNodeBase {
  type: 'container'
  props: BlockProps & ContainerProps & Record<string, unknown>
  children: LayoutNode[]
}

export type LayoutNode =
  (LayoutNodeBase & { type: Exclude<ComponentKey, 'container'> }) | ContainerNode

export interface LayoutDocument {
  version: 1
  nodes: LayoutNode[]
}

export interface DropTarget {
  parentId?: string
  index: number
}

export type BlockTemplateNode = { name: string; style?: LayerStyle } & (
  | {
      type: 'container'
      props: Pick<ContainerProps, 'text'> & Partial<ContainerProps>
      children: BlockTemplateNode[]
    }
  | { type: Exclude<ComponentKey, 'container'>; props: BlockProps }
)
