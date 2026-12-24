<script setup lang="ts">
import { computed } from 'vue'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'

const props = withDefaults(
  defineProps<{ text: string; listStyle?: BlockProps['listStyle']; size?: BlockProps['size'] }>(),
  {
    listStyle: 'bullets',
    size: 'medium',
  },
)

const sizes = { small: 'text-sm', medium: 'text-base', large: 'text-lg' }

const items = computed(() =>
  props.text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean),
)
</script>

<template>
  <component
    :is="listStyle === 'numbers' ? 'ol' : 'ul'"
    class="m-0 space-y-1 pl-6 leading-normal marker:text-accent"
    :class="[sizes[size], listStyle === 'numbers' ? 'list-decimal' : 'list-disc']"
  >
    <li v-for="(item, index) in items" :key="index">{{ item }}</li>
  </component>
</template>
