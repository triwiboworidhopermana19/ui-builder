<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, useTemplateRef, watchEffect } from 'vue'
import { dashboardViews, type DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { useDashboard } from '../dashboard-scope'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ text: string; dataRows?: string }>()

const dashboard = useDashboard()
const fallback = ref<DashboardView>('Overview')
const views = computed(() => {
  const labels = props.dataRows?.split('\n')
  const icons = ['dashboard', 'chart', 'dataTable'] as const

  return dashboardViews.map((id, index) => ({
    id,
    label: labels?.[index]?.trim() || id,
    icon: icons[index],
  }))
})

watchEffect(() => {
  const scope = dashboard?.value

  if (!scope) {
    return
  }

  for (const view of views.value) {
    scope.labels.value[view.id] = view.label
  }
})

const active = computed(() => dashboard?.value?.view.value ?? fallback.value)

const drawerId = useId()
const drawer = useTemplateRef<HTMLDialogElement>('drawer')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const expanded = ref(false)
let observer: ResizeObserver | undefined

function select(view: DashboardView) {
  const scope = dashboard?.value

  if (scope) {
    scope.view.value = view
  } else {
    fallback.value = view
  }

  drawer.value?.close()
}

function open() {
  const panel = drawer.value

  if (!panel || panel.open) {
    return
  }

  panel.showModal()
  expanded.value = true

  const shell = trigger.value?.closest('.dashboard-shell')

  if (!shell) {
    return
  }

  observer = new ResizeObserver(() => {
    if (!trigger.value?.getClientRects().length) {
      drawer.value?.close()
    }
  })

  observer.observe(shell)
}

function closed() {
  expanded.value = false
  observer?.disconnect()
}

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="dashboard-sidebar">
    <div class="dashboard-sidebar-mobile">
      <button
        ref="trigger"
        type="button"
        class="dashboard-icon-button"
        aria-label="Open dashboard navigation"
        aria-haspopup="dialog"
        :aria-controls="drawerId"
        :aria-expanded="expanded"
        @click="open"
      >
        <WorkspaceIcon name="menu" />
      </button>
      <strong>{{ text }}</strong>
    </div>
    <aside class="dashboard-sidebar-desktop">
      <div class="dashboard-brand">
        <WorkspaceIcon name="storefront" /><strong>{{ text }}</strong>
      </div>
      <nav class="dashboard-nav" aria-label="Dashboard views">
        <button
          v-for="view in views"
          :key="view.id"
          type="button"
          :aria-current="active === view.id ? 'page' : undefined"
          @click="select(view.id)"
        >
          <WorkspaceIcon :name="view.icon" />{{ view.label }}
        </button>
      </nav>
    </aside>
    <dialog
      :id="drawerId"
      ref="drawer"
      class="dashboard-drawer"
      aria-label="Dashboard navigation"
      @close="closed"
      @click.self="drawer?.close()"
    >
      <div class="dashboard-drawer-content">
        <div class="dashboard-brand">
          <WorkspaceIcon name="storefront" /><strong>{{ text }}</strong>
          <button
            type="button"
            class="dashboard-icon-button"
            aria-label="Close dashboard navigation"
            autofocus
            @click="drawer?.close()"
          >
            <WorkspaceIcon name="close" />
          </button>
        </div>
        <nav class="dashboard-nav" aria-label="Dashboard views">
          <button
            v-for="view in views"
            :key="view.id"
            type="button"
            :aria-current="active === view.id ? 'page' : undefined"
            @click="select(view.id)"
          >
            <WorkspaceIcon :name="view.icon" />{{ view.label }}
          </button>
        </nav>
      </div>
    </dialog>
  </div>
</template>
