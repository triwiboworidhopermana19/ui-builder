<script setup lang="ts">
import { computed } from 'vue'
import { isExtensionComponentKey } from '@ui-builder/core'
import type { ComponentKey } from '@ui-builder/project-preset/componentDefinitions'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ type: ComponentKey }>()

const iconName = computed(() => {
  const type = props.type

  if (isExtensionComponentKey(type)) {
    return 'container'
  }

  if (type === 'metricComparison' || type === 'targetProgress') {
    return 'metric'
  }

  if (type === 'dashboardWorkspaceBar') {
    return 'dashboardHeader'
  }

  if (type === 'tableDatePicker' || type === 'tableDateRangePicker') {
    return 'dashboardDateFilter'
  }

  return type === 'rankedList' ? 'list' : type
})
</script>

<template>
  <span class="component-glyph" :data-component-glyph="type" aria-hidden="true">
    <WorkspaceIcon :name="iconName" />
  </span>
</template>
