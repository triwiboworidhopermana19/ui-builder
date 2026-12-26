import {
  createBlockNode as instantiateBlock,
  type BlockTemplateNode,
  type LibraryItem as BasicLibraryItem,
} from '@ui-builder/core/library'
import { blockTemplates } from './built-in-block-templates.ts'
import { containerLayoutLabels } from '../layout/container-style.ts'
import { validateLayout } from '../layout/layout.ts'

export type { BlockTemplate, BlockTemplateNode, LibraryView } from '@ui-builder/core/library'
export { blockTemplates }

type BlockKey = keyof typeof blockTemplates
const layoutKeys = [
  'row',
  'column',
  'split',
  'carousel',
  'sidebar',
  'toolbar',
  'inline',
  'disclosure',
] as const
type LayoutKey = (typeof layoutKeys)[number]

export const layoutElements = layoutKeys.map((key) => ({ key, label: containerLayoutLabels[key] }))

export type LibraryItem =
  | Exclude<BasicLibraryItem, { kind: 'block' }>
  | { kind: 'block'; key: BlockKey }
  | { kind: 'layout'; key: LayoutKey }

export function createBlockNode(template: BlockTemplateNode, createId: () => string) {
  return instantiateBlock(template, createId, validateLayout)
}

export function createBlock(key: BlockKey, createId: () => string) {
  return createBlockNode(blockTemplates[key].root, createId)
}

export function createLayoutElement(key: LayoutKey, createId: () => string) {
  const label = containerLayoutLabels[key]
  const node = createBlockNode(
    {
      name: label,
      type: 'container',
      props: {
        text: '',
        layout: key,
        padding: key === 'row' || key === 'column' ? 0 : undefined,
        stackOnMobile: key === 'row',
      },
      children: [],
    },
    createId,
  )

  return { node, label }
}
