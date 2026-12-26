import { codeUiExtension } from '@ui-builder/code-ui'
import { inventoryExtension } from '../../examples/inventory-ui'
import { weddingExtension } from '../../../src/features/editor/templates/wedding/wedding-music'

export const hostExtensions = [codeUiExtension, inventoryExtension, weddingExtension] as const
