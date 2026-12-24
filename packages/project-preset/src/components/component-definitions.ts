import * as v from 'valibot'
import { buttonActionSchema } from '../navigation/page-actions.ts'
import {
  starterComponentDefinitions,
  generalComponentDefinitions,
} from '@ui-builder/core/componentDefinitions'
import { componentCategories as basicCategories } from '@ui-builder/core/componentDefinitions'
import { createComponentPropReader } from '@ui-builder/core/componentDefinitions'
import {
  commerceComponentDefinitions,
  commerceComponentFields,
  commerceComponentSchemas,
} from '@ui-builder/commerce/components'
import {
  analyticsComponentDefinitions,
  analyticsComponentSchemas,
  analyticsFieldSchema,
} from '@ui-builder/dashboard/components'

import { resolveStoreIcon } from '@ui-builder/commerce/storeIcons'

export * from '@ui-builder/core/componentDefinitions'

export const componentCategories = [...basicCategories, 'Commerce', 'Analytics'] as const
const { text, button, image, sectionLink } = commerceComponentFields(
  starterComponentDefinitions,
  generalComponentDefinitions,
)

export const componentDefinitions = {
  ...starterComponentDefinitions,
  text,
  button,
  ...commerceComponentDefinitions,
  ...generalComponentDefinitions,
  image,
  sectionLink,
  ...analyticsComponentDefinitions,
}

export type BuiltInComponentKey = keyof typeof componentDefinitions

export function isComponentKey(key: string): key is BuiltInComponentKey {
  return Object.hasOwn(componentDefinitions, key)
}

export const readBlockProps = createComponentPropReader(componentDefinitions, {
  additional: {
    button: { action: v.optional(buttonActionSchema) },
    ...commerceComponentSchemas,
    ...analyticsComponentSchemas,
  },
  resolveIcon: resolveStoreIcon,
  fieldSchemas: analyticsFieldSchema,
})
