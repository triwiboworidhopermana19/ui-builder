<script setup lang="ts">
import { onBeforeUnmount, ref, useId, useTemplateRef } from 'vue'
import type { DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import DashboardViewLinks from './DashboardViewLinks.vue'

defineProps<{ brand: string; active: DashboardView }>()
const emit = defineEmits<{ select: [view: DashboardView] }>()

const drawerId = useId()
const drawer = useTemplateRef<HTMLDialogElement>('drawer')
const menuButton = useTemplateRef<HTMLButtonElement>('menuButton')
const drawerOpen = ref(false)
let drawerObserver: ResizeObserver | undefined

function openDrawer() {
  const panel = drawer.value

  if (!panel || panel.open) {
    return
  }

  panel.showModal()
  drawerOpen.value = true

  const dashboard = panel.closest('.store-dashboard')

  if (!dashboard) {
    return
  }

  drawerObserver = new ResizeObserver(() => {
    if (!menuButton.value?.getClientRects().length) {
      panel.close()
    }
  })

  drawerObserver.observe(dashboard)
}

function onDrawerClose() {
  drawerOpen.value = false
  drawerObserver?.disconnect()
}

function selectView(view: DashboardView) {
  emit('select', view)
  drawer.value?.close()
}

onBeforeUnmount(() => drawerObserver?.disconnect())
</script>

<template>
  <div class="store-dashboard-mobile-header">
    <button
      ref="menuButton"
      class="store-dashboard-icon-button"
      type="button"
      aria-label="Open dashboard navigation"
      aria-haspopup="dialog"
      :aria-controls="drawerId"
      :aria-expanded="drawerOpen"
      @click="openDrawer"
    >
      <WorkspaceIcon name="menu" />
    </button>
    <span class="store-dashboard-brand">{{ brand }}</span>
  </div>
  <dialog
    :id="drawerId"
    ref="drawer"
    class="store-dashboard-drawer"
    aria-label="Dashboard navigation"
    @close="onDrawerClose"
    @click.self="drawer?.close()"
  >
    <div class="store-dashboard-drawer-content">
      <div class="store-dashboard-drawer-header">
        <div class="store-dashboard-brand">
          <span class="store-dashboard-mark"><WorkspaceIcon name="storefront" /></span>
          <span>{{ brand }}</span>
        </div>
        <button
          class="store-dashboard-icon-button"
          type="button"
          aria-label="Close dashboard navigation"
          autofocus
          @click="drawer?.close()"
        >
          <WorkspaceIcon name="close" />
        </button>
      </div>
      <DashboardViewLinks :active="active" @select="selectView" />
    </div>
  </dialog>
  <aside class="store-dashboard-sidebar">
    <div class="store-dashboard-brand">
      <span class="store-dashboard-mark"><WorkspaceIcon name="storefront" /></span>
      <span>{{ brand }}</span>
    </div>
    <DashboardViewLinks :active="active" @select="selectView" />
  </aside>
</template>
