<script setup lang="ts">
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'

withDefaults(defineProps<{ text: string; dividerStyle?: BlockProps['dividerStyle'] }>(), {
  dividerStyle: 'solid',
})
</script>

<template>
  <div
    class="flex items-center gap-3 py-2 text-sm text-muted"
    role="separator"
    :aria-label="text || undefined"
  >
    <span
      class="flex-1 border-0 border-t border-edge"
      :class="{ 'border-dashed': dividerStyle === 'dashed' }"
    ></span>
    <template v-if="text">
      <span aria-hidden="true">{{ text }}</span>
      <span
        class="flex-1 border-0 border-t border-edge"
        :class="{ 'border-dashed': dividerStyle === 'dashed' }"
      ></span>
    </template>
  </div>
</template>
