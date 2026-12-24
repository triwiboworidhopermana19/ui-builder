<script setup lang="ts">
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { alignmentClasses } from './alignment-classes'

withDefaults(
  defineProps<{
    text: string
    size?: BlockProps['size']
    align?: BlockProps['align']
    textStyle?: BlockProps['textStyle']
  }>(),
  { size: 'medium', align: 'left', textStyle: 'normal' },
)
const sizes = { small: 'text-sm', medium: 'text-base', large: 'text-lg' }
</script>

<template>
  <p
    class="m-0 leading-normal whitespace-pre-wrap"
    :class="[sizes[size], alignmentClasses[align], { 'text-muted': textStyle === 'muted' }]"
  >
    {{ text }}
  </p>
</template>
