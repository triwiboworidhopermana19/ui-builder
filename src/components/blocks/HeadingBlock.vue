<script setup lang="ts">
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { alignmentClasses } from './alignment-classes'

withDefaults(
  defineProps<{
    text: string
    headingLevel?: BlockProps['headingLevel']
    size?: BlockProps['size']
    mobileHeadingSize?: BlockProps['mobileHeadingSize']
    align?: BlockProps['align']
  }>(),
  { headingLevel: 'h3', size: 'medium', mobileHeadingSize: 'inherit', align: 'left' },
)
const sizes = { small: 'text-xl', medium: 'text-2xl', large: 'text-4xl' }

const mobileSizes = {
  inherit: '',
  '20px': '[@media(max-width:640px)]:text-xl',
  '24px': '[@media(max-width:640px)]:text-2xl',
  '30px': '[@media(max-width:640px)]:text-3xl',
  '36px': '[@media(max-width:640px)]:text-4xl',
}
</script>

<template>
  <component
    :is="headingLevel"
    class="m-0 leading-tight"
    :class="[sizes[size], mobileSizes[mobileHeadingSize], alignmentClasses[align]]"
  >
    {{ text }}
  </component>
</template>
