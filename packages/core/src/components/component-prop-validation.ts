import * as v from 'valibot'
import { buttonActionSchema } from '../navigation/page-actions.ts'
import { componentDefinitions, type ComponentKey } from './component-definition-registry.ts'
import { isExtensionComponentKey, type ExtensionRegistry } from './extensions.ts'
import type { ComponentDefinition } from './component-definition-types.ts'
import type { BlockProps, ExtraField } from './component-field-metadata.ts'
import { fieldValueSchema } from './component-field-validation.ts'
import { objectInputSchema, removeUndefinedEntries } from '../validation.ts'

export interface ComponentPropOptions {
  additional?: Readonly<Record<string, v.ObjectEntries>>
  resolveIcon?: (icon: string) => string
  fieldSchemas?: (field: ExtraField) => v.GenericSchema | undefined
}

const defaultProps: Readonly<Record<string, v.ObjectEntries>> = {
  button: { action: v.optional(buttonActionSchema) },
}

function schemaForField(field: ExtraField, resolveIcon: (icon: string) => string) {
  if (field.control !== 'icon') {
    return fieldValueSchema(field)
  }

  return v.optional(
    v.pipe(
      v.string(),
      v.transform((icon) => (icon ? resolveIcon(icon) : '')),
    ),
    field.defaultValue,
  )
}

export function createComponentPropReader(
  definitions: Readonly<Record<string, ComponentDefinition>>,
  options: ComponentPropOptions = {},
) {
  const resolveIcon = options.resolveIcon ?? ((icon: string) => icon)
  const iconSchema = v.pipe(v.string(), v.transform(resolveIcon))

  const schemas = new Map(
    Object.entries(definitions).map(([type, definition]) => {
      const [text, ...fields] = definition.fields
      const fieldSchemas: v.ObjectEntries = Object.fromEntries(
        fields.map((field) => [
          field.key,
          options.fieldSchemas?.(field) ?? schemaForField(field, resolveIcon),
        ]),
      )

      const schema = v.pipe(
        objectInputSchema,
        v.object({
          text: text.control === 'icon' ? iconSchema : v.string(),
          ...defaultProps[type],
          ...options.additional?.[type],
          ...fieldSchemas,
        }),
        v.transform(removeUndefinedEntries),
      )

      return [type, schema]
    }),
  )

  return (
    type: ComponentKey,
    props: Record<string, unknown>,
    extensions?: ExtensionRegistry,
  ): (BlockProps & Record<string, unknown>) | undefined => {
    if (isExtensionComponentKey(type)) {
      return extensions?.readProps(type, props)
    }

    const schema = schemas.get(type)

    if (!schema) {
      return
    }

    const result = v.safeParse(schema, props, { abortEarly: true })

    if (result.success) {
      return result.output
    }
  }
}

export const readBlockProps = createComponentPropReader(componentDefinitions)
