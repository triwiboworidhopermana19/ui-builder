import * as v from 'valibot'
import {
  basicButtonActionSchemas,
  buttonActions as basicButtonActions,
  type ButtonAction,
} from '@ui-builder/core/pageActions'
import { objectInputSchema } from '@ui-builder/core/validation'
import { commerceButtonActions, commerceButtonActionSchemas } from '@ui-builder/commerce/navigation'

export * from '@ui-builder/core/pageActions'

export const buttonActions = [...basicButtonActions, ...commerceButtonActions] as const
export const buttonActionSchema = v.pipe(
  objectInputSchema,
  v.variant('kind', [...basicButtonActionSchemas, ...commerceButtonActionSchemas]),
)

export function readButtonAction(value: unknown): ButtonAction | undefined {
  const result = v.safeParse(buttonActionSchema, value, { abortEarly: true })
  if (result.success) return result.output
}
