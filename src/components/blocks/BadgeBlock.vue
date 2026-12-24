<script setup lang="ts">
import type { BlockProps, BlockTone } from '@ui-builder/project-preset/componentDefinitions'
import { toneClasses } from './tone-classes'

withDefaults(defineProps<{ text: string; tone?: BlockTone; size?: BlockProps['size'] }>(), {
  tone: 'neutral',
  size: 'medium',
})
const sizes = {
  small: 'px-2 text-[0.6875rem]',
  medium: 'px-2.5 py-0.5 text-xs',
  large: 'px-3 py-1 text-sm',
}
</script>

<template>
  <span
    class="inline-block max-w-full rounded-full border leading-5 font-semibold"
    :class="[toneClasses[tone], sizes[size]]"
  >
    {{ text }}
  </span>
</template>
