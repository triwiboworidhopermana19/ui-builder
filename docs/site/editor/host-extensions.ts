import { codeUiExtension } from '@ui-builder/code-ui'
import { inventoryExtension } from '../../examples/inventory-ui'

export const hostExtensions = [codeUiExtension, inventoryExtension] as const
