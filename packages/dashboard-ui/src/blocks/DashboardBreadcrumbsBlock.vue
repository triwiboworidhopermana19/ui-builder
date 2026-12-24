<script setup lang="ts">
import { useDashboard } from '../dashboard-scope'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

defineProps<{ text: string }>()

const dashboard = useDashboard()
</script>

<template>
  <nav class="dashboard-breadcrumbs" aria-label="Breadcrumb">
    <ol>
      <li>
        <button
          v-if="dashboard && dashboard.view.value !== 'Overview'"
          type="button"
          @click="dashboard.view.value = 'Overview'"
        >
          {{ text }}
        </button>
        <span v-else>{{ text }}</span>
      </li>
      <li aria-current="page">
        <WorkspaceIcon name="chevron" />
        {{ dashboard?.labels.value[dashboard.view.value] ?? 'Overview' }}
      </li>
    </ol>
  </nav>
</template>
