<script setup lang="ts">
import type { BlockProps, BlockTone } from '@ui-builder/project-preset/componentDefinitions'
import { toneClasses } from './tone-classes'

withDefaults(
  defineProps<{
    text: string
    description?: string
    tone?: BlockTone
    size?: BlockProps['size']
  }>(),
  {
    tone: 'neutral',
    size: 'medium',
  },
)
const spacing = { small: 'px-3 py-2', medium: 'px-4 py-3', large: 'px-5 py-4' }
</script>

<template>
  <div class="rounded-lg border border-l-4" :class="[toneClasses[tone], spacing[size]]">
    <h3 v-if="text" class="m-0 text-base leading-tight">{{ text }}</h3>
    <p
      v-if="description"
      class="m-0 text-sm leading-relaxed whitespace-pre-wrap"
      :class="{ 'mt-1': text }"
    >
      {{ description }}
    </p>
  </div>
</template>
