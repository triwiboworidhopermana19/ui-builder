<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { dashboardViews, type DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import { useDashboard } from '../dashboard-scope'

const props = defineProps<{ text: string; description?: string; workspaceNotice?: string }>()
const workspace = computed(() => props.text || 'Workspace')
const account = computed(() => props.description || 'Store team')
const dashboard = useDashboard()
const id = useId()
const query = ref('')
const reports = computed(() =>
  dashboardViews
    .map((view) => ({ view, label: dashboard?.value?.labels.value[view] ?? view }))
    .filter(({ label }) => label.toLowerCase().includes(query.value.trim().toLowerCase())),
)

async function navigate(view: DashboardView, event: MouseEvent) {
  const scope = dashboard?.value
  if (!scope) {
    return
  }

  const trigger = event.currentTarget as HTMLButtonElement
  const root = trigger.closest('.dashboard-shell')
  trigger.closest<HTMLElement>('[popover]')?.hidePopover()
  scope.view.value = view
  await nextTick()
  const panel = root?.querySelector<HTMLElement>(`[data-dashboard-report-view="${view}"]`)

  if (panel) {
    panel.focus({ preventScroll: true })
    root?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
}
</script>

<template>
  <header class="dashboard-workspace-bar">
    <div class="dashboard-workspace-identity">
      <span class="dashboard-workspace-mark"><WorkspaceIcon name="dashboard" /></span>
      <strong>{{ workspace }}</strong>
    </div>

    <div v-if="dashboard" class="dashboard-workspace-actions">
      <button type="button" :popovertarget="`${id}-search`" aria-label="Search reports">
        <WorkspaceIcon name="search" />
        <span class="dashboard-workspace-action-label">Search reports</span>
      </button>
      <button type="button" :popovertarget="`${id}-activity`" aria-label="Workspace activity">
        <WorkspaceIcon name="bell" />
      </button>
      <button type="button" :popovertarget="`${id}-account`" aria-label="Workspace account">
        <WorkspaceIcon name="user" />
        <span class="dashboard-workspace-action-label">{{ account }}</span>
      </button>
    </div>

    <div
      :id="`${id}-search`"
      class="dashboard-workspace-popup"
      role="dialog"
      aria-label="Search reports"
      popover="auto"
    >
      <h3>Search reports</h3>
      <input
        v-model="query"
        type="search"
        aria-label="Filter reports"
        placeholder="Filter by report name"
        autofocus
      />
      <p v-if="!reports.length" role="status">No matching reports.</p>
      <button
        v-for="{ view, label } in reports"
        :key="view"
        type="button"
        @click="navigate(view, $event)"
      >
        {{ label }}
      </button>
    </div>
    <div
      :id="`${id}-activity`"
      class="dashboard-workspace-popup"
      role="dialog"
      aria-label="Workspace activity"
      popover="auto"
    >
      <h3>Workspace activity</h3>
      <p v-if="workspaceNotice">{{ workspaceNotice }}</p>
      <button type="button" @click="navigate('Orders', $event)">Review orders and inventory</button>
    </div>
    <div
      :id="`${id}-account`"
      class="dashboard-workspace-popup"
      role="dialog"
      aria-label="Workspace account"
      popover="auto"
    >
      <h3>{{ account }}</h3>
      <p>{{ workspace }}</p>
      <button type="button" @click="navigate('Overview', $event)">Back to overview</button>
    </div>
  </header>
</template>
