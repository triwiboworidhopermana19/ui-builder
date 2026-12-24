<script setup lang="ts">
import { watchEffect } from 'vue'
import { type DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { useDashboard } from '../dashboard-scope'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = withDefaults(defineProps<{ text: string; dashboardView?: DashboardView }>(), {
  dashboardView: 'Overview',
})

const dashboard = useDashboard()
const icons = { Overview: 'dashboard', Traffic: 'chart', Orders: 'dataTable' } as const

watchEffect((onCleanup) => {
  const scope = dashboard?.value

  if (!scope) {
    return
  }

  const destination = props.dashboardView
  const label = props.text || destination

  scope.labels.value[destination] = label

  onCleanup(() => {
    if (scope.labels.value[destination] === label) {
      scope.labels.value[destination] = destination
    }
  })
})

function navigate() {
  if (dashboard?.value) {
    dashboard.value.view.value = props.dashboardView
  }
}
</script>

<template>
  <button
    type="button"
    class="dashboard-nav-link"
    data-dashboard-nav-link
    :title="text || dashboardView"
    :aria-current="dashboard?.view.value === dashboardView ? 'page' : undefined"
    @click="navigate"
  >
    <WorkspaceIcon :name="icons[dashboardView]" />
    <span>{{ text || dashboardView }}</span>
  </button>
</template>
