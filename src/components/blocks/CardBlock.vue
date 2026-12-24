<script setup lang="ts">
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { alignmentClasses } from './alignment-classes'

withDefaults(
  defineProps<{
    text: string
    description?: string
    size?: BlockProps['size']
    cardStyle?: BlockProps['cardStyle']
    align?: BlockProps['align']
  }>(),
  { size: 'medium', cardStyle: 'elevated', align: 'left' },
)
const padding = { small: 'p-3', medium: 'p-5', large: 'p-7' }
const surfaces = { elevated: 'bg-white shadow-sm', outline: 'bg-transparent', filled: 'bg-control' }
</script>

<template>
  <div
    class="rounded-xl border border-edge"
    :class="[padding[size], surfaces[cardStyle], alignmentClasses[align]]"
  >
    <h3 v-if="text" class="m-0 text-lg leading-tight">{{ text }}</h3>
    <p
      v-if="description"
      class="m-0 leading-relaxed whitespace-pre-wrap text-muted"
      :class="{ 'mt-2': text }"
    >
      {{ description }}
    </p>
  </div>
</template>
