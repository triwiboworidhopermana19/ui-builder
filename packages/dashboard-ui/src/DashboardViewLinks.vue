<script setup lang="ts">
import { dashboardViews, type DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

defineProps<{ active: DashboardView }>()
const emit = defineEmits<{ select: [view: DashboardView] }>()
const icons = { Overview: 'dashboard', Traffic: 'chart', Orders: 'dataTable' } as const
</script>

<template>
  <nav class="store-dashboard-nav" aria-label="Dashboard views">
    <button
      v-for="view in dashboardViews"
      :key="view"
      type="button"
      :aria-current="active === view ? 'page' : undefined"
      @click="emit('select', view)"
    >
      <WorkspaceIcon :name="icons[view]" />
      {{ view }}
    </button>
  </nav>
</template>
