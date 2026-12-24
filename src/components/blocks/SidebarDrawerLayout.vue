<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  useId,
  useTemplateRef,
  watch,
} from 'vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import { sidebarPreferencesKey } from '@ui-builder/dashboard-ui/dashboard-scope'

const props = defineProps<{
  label: string
  preview: boolean
  viewportWidth: number
  sidebarId?: string
  selectedLayerId?: string
}>()

const root = useTemplateRef<HTMLDivElement>('root')
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const navigationId = useId()
const compact = ref(false)

const useDrawer = computed(() => props.preview && compact.value)
const compactEditor = computed(() => !props.preview && compact.value)

const preferences = inject(
  sidebarPreferencesKey,
  () =>
    reactive({
      desktopDesign: '',
      desktopPreview: '',
      mobile: { design: '', openDrawer: '' },
      tablet: { design: '', openDrawer: '' },
    }),
  true,
)

const compactPreferences = computed(() =>
  props.viewportWidth <= 640 ? preferences.mobile : preferences.tablet,
)

const drawerId = computed(() => props.sidebarId ?? navigationId)

const expanded = computed(
  () => useDrawer.value && compactPreferences.value.openDrawer === drawerId.value,
)

const editorExpanded = computed(() => compactPreferences.value.design === 'expanded')
const desktopPreference = computed(() => (props.preview ? 'desktopPreview' : 'desktopDesign'))

const collapsed = computed(
  () => !compact.value && preferences[desktopPreference.value] === 'collapsed',
)

const toggleLabel = computed(() => (collapsed.value ? 'Expand sidebar' : 'Collapse sidebar'))
let observer: ResizeObserver | undefined

function toggleDesktopSidebar() {
  preferences[desktopPreference.value] = collapsed.value ? 'expanded' : 'collapsed'
}

function toggleCompactEditor() {
  compactPreferences.value.design = editorExpanded.value ? 'collapsed' : 'expanded'
}

function measure() {
  const sidebar = root.value
  compact.value = sidebar?.closest('.dashboard-shell')
    ? sidebar.ownerDocument.defaultView
        ?.getComputedStyle(sidebar)
        .getPropertyValue('--dashboard-compact')
        .trim() === '1'
    : props.viewportWidth < 896
}

onMounted(() => {
  measure()
  const shell = root.value?.closest('.dashboard-shell')

  if (!shell) {
    return
  }

  observer = new ResizeObserver(measure)
  observer.observe(shell)
})
watch(() => [props.preview, props.viewportWidth], measure)
watch(
  [compactEditor, () => props.selectedLayerId],
  ([isCompact, selected]) => {
    if (isCompact && selected) {
      compactPreferences.value.design = 'expanded'
    }
  },
  { immediate: true },
)
watch(
  [dialog, expanded],
  ([drawer, shouldOpen]) => {
    if (!drawer || drawer.open === shouldOpen) {
      return
    }
    if (shouldOpen) {
      drawer.showModal()
    } else {
      drawer.close()
    }
  },
  { flush: 'post' },
)
onBeforeUnmount(() => observer?.disconnect())

function closeDrawer() {
  compactPreferences.value.openDrawer = ''
}

function onDrawerClick(event: MouseEvent) {
  if (
    event.target === dialog.value ||
    (event.target as Element).closest('[data-dashboard-nav-link], a[data-page-link]')
  ) {
    closeDrawer()
  }
}
</script>

<template>
  <div ref="root" class="dashboard-sidebar" :data-collapsed="collapsed ? '' : undefined">
    <template v-if="useDrawer">
      <div class="dashboard-sidebar-trigger">
        <button
          type="button"
          class="dashboard-icon-button"
          aria-label="Open dashboard navigation"
          aria-haspopup="dialog"
          :aria-controls="navigationId"
          :aria-expanded="expanded"
          @click="compactPreferences.openDrawer = drawerId"
        >
          <WorkspaceIcon name="menu" />
        </button>
        <strong>{{ label }}</strong>
      </div>
      <dialog
        :id="navigationId"
        ref="dialog"
        class="dashboard-drawer"
        aria-label="Dashboard navigation"
        @click="onDrawerClick"
        @cancel.prevent="closeDrawer"
      >
        <div class="dashboard-drawer-content">
          <div class="dashboard-drawer-actions">
            <button
              type="button"
              class="dashboard-icon-button"
              aria-label="Close dashboard navigation"
              autofocus
              @click="closeDrawer"
            >
              <WorkspaceIcon name="close" />
            </button>
          </div>
          <nav aria-label="Dashboard views"><slot /></nav>
        </div>
      </dialog>
    </template>
    <template v-else>
      <div v-if="compactEditor" class="dashboard-editor-navigation-bar">
        <button
          class="dashboard-sidebar-trigger dashboard-editor-navigation"
          type="button"
          :aria-label="editorExpanded ? 'Hide navigation layers' : 'Show navigation layers'"
          :aria-expanded="editorExpanded"
          :aria-controls="navigationId"
          @click.stop="toggleCompactEditor"
        >
          <WorkspaceIcon name="menu" />
          <strong>{{ label }}</strong>
          <span>{{ editorExpanded ? 'Hide links' : 'Show links' }}</span>
        </button>
      </div>
      <div v-else class="dashboard-desktop-navigation-bar">
        <button
          type="button"
          class="dashboard-icon-button dashboard-desktop-toggle"
          :aria-label="toggleLabel"
          :title="toggleLabel"
          :aria-expanded="!collapsed"
          :aria-controls="navigationId"
          @click.stop="toggleDesktopSidebar"
        >
          <WorkspaceIcon name="dashboardSidebar" />
        </button>
      </div>
      <aside v-show="!compactEditor || editorExpanded" class="dashboard-sidebar-content">
        <nav :id="navigationId" aria-label="Dashboard views"><slot /></nav>
      </aside>
    </template>
  </div>
</template>
