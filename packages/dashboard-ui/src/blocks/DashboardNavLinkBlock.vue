<script setup lang="ts">
import { nextTick, watchEffect } from 'vue'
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

async function navigate(event: MouseEvent) {
  const scope = dashboard?.value
  if (!scope || scope.view.value === props.dashboardView) {
    return
  }

  const dashboardRoot = (event.currentTarget as HTMLButtonElement).closest('.dashboard-shell')
  scope.view.value = props.dashboardView
  await nextTick()
  const panel = dashboardRoot?.querySelector<HTMLElement>(
    `[data-dashboard-report-view="${props.dashboardView}"]`,
  )
  if (panel) {
    panel.focus({ preventScroll: true })
    dashboardRoot?.scrollIntoView({ block: 'start', behavior: 'instant' })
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
