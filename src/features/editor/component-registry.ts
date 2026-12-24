import type { Component } from 'vue'
import { dashboardBlockComponents } from '@ui-builder/dashboard-ui/editor'
import { commerceBlockComponents } from '@ui-builder/commerce-ui/editor'
import AccordionBlock from '../../components/blocks/AccordionBlock.vue'
import AlertBlock from '../../components/blocks/AlertBlock.vue'
import AvatarBlock from '../../components/blocks/AvatarBlock.vue'
import BadgeBlock from '../../components/blocks/BadgeBlock.vue'
import ButtonBlock from '../../components/blocks/ButtonBlock.vue'
import CardBlock from '../../components/blocks/CardBlock.vue'
import ContactFormBlock from '../../components/blocks/ContactFormBlock.vue'
import ContainerBlock from '../../components/blocks/ContainerBlock.vue'
import CountdownBlock from '../../components/blocks/CountdownBlock.vue'
import DividerBlock from '../../components/blocks/DividerBlock.vue'
import HeadingBlock from '../../components/blocks/HeadingBlock.vue'
import ImageBlock from '../../components/blocks/ImageBlock.vue'
import ListBlock from '../../components/blocks/ListBlock.vue'
import QuoteBlock from '../../components/blocks/QuoteBlock.vue'
import SectionLinkBlock from '../../components/blocks/SectionLinkBlock.vue'
import StatisticBlock from '../../components/blocks/StatisticBlock.vue'
import TextBlock from '../../components/blocks/TextBlock.vue'
import {
  componentDefinitions,
  isComponentKey,
  type BuiltInComponentKey,
} from '@ui-builder/project-preset/componentDefinitions'
import { extensionComponents, type EditorField } from './builder-extensions'

export type { ComponentKey } from '@ui-builder/project-preset/componentDefinitions'

const builtInComponents = {
  ...commerceBlockComponents,
  ...dashboardBlockComponents,
  heading: HeadingBlock,
  text: TextBlock,
  button: ButtonBlock,
  container: ContainerBlock,
  countdown: CountdownBlock,
  card: CardBlock,
  contactForm: ContactFormBlock,
  sectionLink: SectionLinkBlock,
  badge: BadgeBlock,
  alert: AlertBlock,
  accordion: AccordionBlock,
  image: ImageBlock,
  avatar: AvatarBlock,
  quote: QuoteBlock,
  statistic: StatisticBlock,
  list: ListBlock,
  divider: DividerBlock,
} satisfies Record<BuiltInComponentKey, Component>

type EditorComponent = {
  label: string
  category: string
  fields: readonly EditorField[]
  component: Component
}

const builtInEntries: Record<string, EditorComponent> = Object.fromEntries(
  Object.keys(componentDefinitions)
    .filter(isComponentKey)
    .map((key) => [key, { ...componentDefinitions[key], component: builtInComponents[key] }]),
)

export const componentRegistry: Readonly<Record<string, EditorComponent>> = {
  ...builtInEntries,
  ...extensionComponents,
}
