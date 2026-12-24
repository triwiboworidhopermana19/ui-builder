import {
  createBlockNode as instantiateBlock,
  type BlockTemplateNode,
  type LibraryItem as BasicLibraryItem,
} from '@ui-builder/core/library'
import { blockTemplates } from './built-in-block-templates.ts'
import { validateLayout } from '../layout/layout.ts'

export type { BlockTemplate, BlockTemplateNode, LibraryView } from '@ui-builder/core/library'
export { blockTemplates }

type BlockKey = keyof typeof blockTemplates
export type LibraryItem =
  Exclude<BasicLibraryItem, { kind: 'block' }> | { kind: 'block'; key: BlockKey }

export function createBlockNode(template: BlockTemplateNode, createId: () => string) {
  return instantiateBlock(template, createId, validateLayout)
}

export function createBlock(key: BlockKey, createId: () => string) {
  return createBlockNode(blockTemplates[key].root, createId)
}
