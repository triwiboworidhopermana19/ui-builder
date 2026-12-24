export {
  propertySections,
  librarySampleImage,
  librarySampleImageAlt,
  normalizeImageSource,
  type BlockTone,
  type BlockProps,
  type ComponentField,
} from './component-field-metadata.ts'
export {
  componentCategories,
  componentDefinitions,
  isComponentKey,
  type BuiltInComponentKey,
  type ComponentKey,
} from './component-definition-registry.ts'
export { createComponentPropReader, readBlockProps } from './component-prop-validation.ts'
export {
  generalComponentDefinitions,
  starterComponentDefinitions,
} from './component-definition-generic.ts'
export type { ComponentDefinition } from './component-definition-types.ts'
export { contactFormCopy } from './contact-form.ts'
