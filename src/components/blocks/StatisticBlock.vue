<script setup lang="ts">
import type { BlockProps, BlockTone } from '@ui-builder/project-preset/componentDefinitions'
import { alignmentClasses } from './alignment-classes'
import { toneClasses } from './tone-classes'

withDefaults(
  defineProps<{
    text: string
    description?: string
    tone?: BlockTone
    align?: BlockProps['align']
  }>(),
  {
    tone: 'neutral',
    align: 'left',
  },
)
</script>

<template>
  <dl
    class="m-0 flex flex-col gap-1 rounded-lg border p-4"
    :class="[toneClasses[tone], alignmentClasses[align]]"
  >
    <dt class="text-sm font-medium" :class="{ 'sr-only': !description }">
      {{ description || 'Statistic' }}
    </dt>
    <dd class="order-first m-0 text-3xl leading-none font-bold tabular-nums">{{ text }}</dd>
  </dl>
</template>
