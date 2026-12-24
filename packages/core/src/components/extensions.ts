import * as v from 'valibot'
import { hexColorSchema, removeUndefinedEntries } from '../validation.ts'
import { propertySections, type BlockProps } from './component-field-metadata.ts'
import { fieldValueSchema } from './component-field-validation.ts'

export const extensionApiVersion = 1

export type ExtensionComponentKey = `${string}/${string}`

const extensionNamePattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const fieldKeyPattern = /^[a-z][a-zA-Z0-9]{0,63}$/
const eventHandlerKeyPattern = /^on[A-Z]/

const reservedProps = new Set([
  'class',
  'style',
  'key',
  'ref',
  'is',
  'innerHTML',
  'textContent',
  'constructor',
  'prototype',
  'action',
  'searchTarget',
  'align',
  'size',
])

const fieldKey = v.pipe(
  v.string(),
  v.regex(fieldKeyPattern),
  v.check((key) => !reservedProps.has(key) && !eventHandlerKeyPattern.test(key)),
)

const fieldBase = {
  key: fieldKey,
  label: v.pipe(v.string(), v.nonEmpty()),
  section: v.picklist(propertySections),
}

const fieldSchema = v.variant('control', [
  v.object({ ...fieldBase, control: v.literal('text'), defaultValue: v.string() }),
  v.object({ ...fieldBase, control: v.literal('textarea'), defaultValue: v.string() }),
  v.object({ ...fieldBase, control: v.literal('image-source'), defaultValue: v.string() }),
  v.object({ ...fieldBase, control: v.literal('color'), defaultValue: hexColorSchema }),
  v.object({ ...fieldBase, control: v.literal('toggle'), defaultValue: v.boolean() }),
  v.object({
    ...fieldBase,
    control: v.literal('select'),
    defaultValue: v.string(),
    options: v.array(v.object({ label: v.string(), value: v.string() })),
  }),
])

export type ExtensionField = v.InferOutput<typeof fieldSchema>

export interface ExtensionComponentDefinition {
  label: string
  category: string
  fields: readonly ExtensionField[]
}

export interface BuilderExtension<
  Definition extends ExtensionComponentDefinition = ExtensionComponentDefinition,
> {
  id: string
  apiVersion: typeof extensionApiVersion
  components: Readonly<Record<string, Definition>>
}

export interface ExtensionRegistry {
  keys(): readonly ExtensionComponentKey[]
  get(key: string): ExtensionComponentDefinition | undefined
  readProps(key: string, props: unknown): (BlockProps & Record<string, unknown>) | undefined
}

const componentSchema = v.object({
  label: v.pipe(v.string(), v.nonEmpty()),
  category: v.pipe(v.string(), v.nonEmpty()),
  fields: v.pipe(v.array(fieldSchema), v.maxLength(64)),
})

function nameIsValid(name: string) {
  return name.length <= 48 && extensionNamePattern.test(name)
}

export function isExtensionComponentKey(key: string): key is ExtensionComponentKey {
  const parts = key.split('/')

  return parts.length === 2 && parts.every(nameIsValid)
}

function registerComponent(key: ExtensionComponentKey, definition: ExtensionComponentDefinition) {
  const result = v.safeParse(componentSchema, definition)

  if (!result.success) {
    throw new Error(`Invalid component definition for ${key}.`)
  }

  const { fields } = result.output
  const text = fields[0]

  if (text?.key !== 'text' || (text.control !== 'text' && text.control !== 'textarea')) {
    throw new Error(`Component ${key} needs a text field first.`)
  }

  if (new Set(fields.map(({ key }) => key)).size !== fields.length) {
    throw new Error(`Duplicate field in component ${key}.`)
  }

  const schema = v.pipe(
    v.object({
      ...Object.fromEntries(fields.map((field) => [field.key, fieldValueSchema(field)])),
      text: v.string(),
    }),
    v.transform(removeUndefinedEntries),
  )

  if (!v.safeParse(schema, { text: text.defaultValue }).success) {
    throw new Error(`Invalid field default in component ${key}.`)
  }

  return {
    definition: result.output,
    readProps(props: unknown): (BlockProps & Record<string, unknown>) | undefined {
      const result = v.safeParse(schema, props)

      if (result.success) {
        return result.output
      }
    },
  }
}

export function createExtensionRegistry(
  extensions: readonly BuilderExtension[],
): ExtensionRegistry {
  const ids = new Set<string>()
  const components = new Map<string, ReturnType<typeof registerComponent>>()
  const keys: ExtensionComponentKey[] = []

  for (const { id, apiVersion, components: definitions } of extensions) {
    if (!nameIsValid(id)) {
      throw new Error(`Invalid extension ID: ${id}.`)
    }

    if (apiVersion !== extensionApiVersion) {
      throw new Error(`Unsupported extension API version for ${id}.`)
    }

    if (ids.has(id)) {
      throw new Error(`Duplicate extension ID: ${id}.`)
    }

    ids.add(id)

    for (const [name, definition] of Object.entries(definitions)) {
      if (!nameIsValid(name)) {
        throw new Error(`Invalid component name in ${id}: ${name}.`)
      }

      const key: ExtensionComponentKey = `${id}/${name}`
      components.set(key, registerComponent(key, definition))
      keys.push(key)
    }
  }

  return Object.freeze({
    keys: () => Object.freeze([...keys]),
    get: (key: string) => components.get(key)?.definition,
    readProps: (key: string, props: unknown) => components.get(key)?.readProps(props),
  })
}
