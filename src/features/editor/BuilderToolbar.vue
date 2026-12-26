<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import type { EditorExportAdapter } from './export/export-adapters'
import type { BuilderProject } from '@ui-builder/project-preset'
import BuilderExport from './export/BuilderExport.vue'
import { downloadProject } from './export/useBuilderExport'
import type { ProjectCheck, RepairPageDestination } from './export/project-checks'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import { viewportDevices, type ViewportDevice } from './canvas/viewport-devices'
import type { ExportGuideControl } from './editor-guide'

const props = defineProps<{
  project: BuilderProject
  pageId: string
  adapters?: readonly EditorExportAdapter[]
  importing: boolean
  canUndo: boolean
  canRedo: boolean
  isPreview: boolean
  websitePreview: boolean
  sharedCanvas?: boolean
  canPickPreviewLayer: boolean
  mainEdit: boolean
  canReturnToPreview: boolean
  device: ViewportDevice
  repairPageDestination: RepairPageDestination
}>()

const showLoading = defineModel<boolean>('showLoading', { required: true })
const pickingPreviewLayer = defineModel<boolean>('pickingPreviewLayer', { required: true })

const emit = defineEmits<{
  history: [direction: 'undo' | 'redo']
  import: [event: Event]
  'toggle-preview': []
  'preview-website': []
  'finish-main-component': [apply: boolean]
  'apply-and-return': []
  'locate-project-check': [issue: ProjectCheck]
  'update:device': [device: ViewportDevice]
}>()

const importInput = useTemplateRef('importInput')
const previewButton = useTemplateRef('previewButton')
const websitePreviewButton = useTemplateRef('websitePreviewButton')
const editElementButton = useTemplateRef('editElementButton')
const builderExport = useTemplateRef('builderExport')
const actionsMenu = useTemplateRef('actionsMenu')
const actionsSummary = useTemplateRef('actionsSummary')
const actionsContent = useTemplateRef('actionsContent')
const compactQuery = window.matchMedia('(max-width: 42rem)')
const compactToolbar = ref(compactQuery.matches)
const compactActions = computed(() =>
  compactToolbar.value && !props.isPreview ? actionsContent.value : undefined,
)

function updateCompactToolbar(event: MediaQueryListEvent) {
  compactToolbar.value = event.matches
}

onMounted(() => compactQuery.addEventListener('change', updateCompactToolbar))
onUnmounted(() => compactQuery.removeEventListener('change', updateCompactToolbar))

watch([compactToolbar, () => props.isPreview], ([compact, preview]) => {
  if ((!compact || preview) && actionsMenu.value) {
    actionsMenu.value.open = false
  }
})

const previewLabel = computed(() => {
  if (props.isPreview) {
    return 'Back to editor'
  }

  return props.canReturnToPreview ? 'Return to preview' : 'Editor preview'
})

function chooseDevice(event: Event) {
  const label = (event.currentTarget as HTMLSelectElement).value
  const device = viewportDevices.find((option) => option.label === label)

  if (device) {
    emit('update:device', device)
  }
}

function closeActions() {
  if (actionsMenu.value?.open) {
    actionsMenu.value.open = false
    actionsSummary.value?.focus()
  }
}

function runHistory(direction: 'undo' | 'redo') {
  if (direction === 'undo' ? props.canUndo : props.canRedo) {
    emit('history', direction)
    closeActions()
  }
}

function openImportDialog() {
  importInput.value?.click()
  closeActions()
}

function saveProject() {
  downloadProject(props.project)
  closeActions()
}

function focusPreviewButton() {
  previewButton.value?.focus()
}

function focusWebsitePreviewButton() {
  websitePreviewButton.value?.focus()
}

function focusEditElementButton() {
  editElementButton.value?.focus({ preventScroll: true })
}

function openProjectChecks() {
  return builderExport.value?.openProjectChecks()
}

function focusExportControl(control: ExportGuideControl) {
  return builderExport.value?.focusExportControl(control)
}

defineExpose({
  focusPreviewButton,
  focusWebsitePreviewButton,
  focusEditElementButton,
  openProjectChecks,
  focusExportControl,
})
</script>

<template>
  <header
    class="workspace-bar"
    :class="{ 'workspace-bar-task': isPreview || mainEdit || canReturnToPreview }"
  >
    <div class="workspace-bar-start">
      <h1 class="workspace-brand" aria-label="UI Builder">
        <span class="workspace-mark"><WorkspaceIcon name="mark" /></span>
        <span class="workspace-brand-label">UI Builder</span>
      </h1>
      <Teleport :to="compactActions ?? 'body'" :disabled="!compactActions">
        <div v-if="!isPreview" class="workspace-history" role="group" aria-label="Edit history">
          <button
            class="workspace-button workspace-icon-button"
            type="button"
            aria-label="Undo"
            title="Undo"
            :aria-disabled="!canUndo"
            @click="runHistory('undo')"
          >
            <WorkspaceIcon name="undo" />
            <span class="workspace-menu-label">Undo</span>
          </button>
          <button
            class="workspace-button workspace-icon-button"
            type="button"
            aria-label="Redo"
            title="Redo"
            :aria-disabled="!canRedo"
            @click="runHistory('redo')"
          >
            <WorkspaceIcon name="redo" />
            <span class="workspace-menu-label">Redo</span>
          </button>
        </div>
      </Teleport>
    </div>
    <div class="workspace-bar-center">
      <select
        v-if="compactToolbar"
        class="workspace-device-select"
        aria-label="Device viewport"
        data-guide-control="mobile-viewport"
        :value="device.label"
        @change="chooseDevice"
      >
        <option v-for="option in viewportDevices" :key="option.label">
          {{ option.label }}
        </option>
      </select>
      <div v-else class="workspace-devices" role="group" aria-label="Device viewport">
        <button
          v-for="deviceOption in viewportDevices"
          :key="deviceOption.label"
          class="workspace-device"
          type="button"
          :title="`${deviceOption.width} × ${deviceOption.height} px`"
          :data-guide-control="`${deviceOption.label.toLowerCase()}-viewport`"
          :aria-pressed="device.label === deviceOption.label"
          @click="emit('update:device', deviceOption)"
        >
          <WorkspaceIcon :name="deviceOption.icon" />
          {{ deviceOption.label }}
        </button>
      </div>
    </div>
    <div class="workspace-bar-end">
      <label v-if="isPreview && !websitePreview" class="workspace-button flex items-center gap-2">
        <input v-model="showLoading" type="checkbox" data-guide-control="show-loading-states" />
        Show loading states
      </label>
      <button
        v-if="canPickPreviewLayer"
        ref="editElementButton"
        type="button"
        class="workspace-button workspace-pick-layer"
        :aria-pressed="pickingPreviewLayer"
        @click="pickingPreviewLayer = !pickingPreviewLayer"
      >
        <WorkspaceIcon name="cursor" />
        Edit element
      </button>
      <div
        v-if="mainEdit"
        class="flex flex-wrap items-center justify-end gap-1.5"
        role="group"
        aria-label="Main component editing"
      >
        <button
          type="button"
          class="workspace-button"
          @click="emit('finish-main-component', false)"
        >
          Cancel
        </button>
        <button
          type="button"
          class="workspace-button"
          :class="{ 'workspace-preview-button': !canReturnToPreview }"
          data-guide-control="apply-reusable"
          @click="emit('finish-main-component', true)"
        >
          Apply changes
        </button>
        <button
          v-if="canReturnToPreview"
          type="button"
          class="workspace-button workspace-preview-button"
          @click="emit('apply-and-return')"
        >
          Apply &amp; return to preview
        </button>
      </div>
      <Teleport :to="compactActions ?? 'body'" :disabled="!compactActions">
        <div
          v-if="!isPreview && !mainEdit"
          class="workspace-files"
          role="group"
          aria-label="Canvas files"
        >
          <button
            class="workspace-button workspace-icon-button"
            type="button"
            aria-label="Import JSON"
            title="Import JSON"
            data-guide-control="import-project"
            :disabled="importing"
            @click="openImportDialog"
          >
            <WorkspaceIcon name="import" />
            <span class="workspace-file-label">Import</span>
          </button>
          <button
            class="workspace-button workspace-icon-button"
            type="button"
            aria-label="Save project JSON"
            title="Save project JSON"
            data-guide-control="save-project"
            @click="saveProject"
          >
            <WorkspaceIcon name="save" />
            <span class="workspace-file-label">
              {{ compactToolbar ? 'Save project JSON' : 'Save' }}
            </span>
          </button>
          <BuilderExport
            ref="builderExport"
            :project="project"
            :adapters="adapters"
            :page-id="pageId"
            :device="device"
            :repair-page-destination="repairPageDestination"
            @locate="emit('locate-project-check', $event)"
          />
          <input
            ref="importInput"
            type="file"
            aria-label="Project JSON file"
            accept=".json,application/json"
            hidden
            @change="emit('import', $event)"
          />
        </div>
      </Teleport>
      <Teleport :to="compactActions ?? 'body'" :disabled="!compactActions || canReturnToPreview">
        <button
          v-if="!mainEdit && (!sharedCanvas || isPreview)"
          ref="previewButton"
          class="workspace-button"
          :class="{
            'workspace-editor-preview': !isPreview && !canReturnToPreview,
            'workspace-preview-button': isPreview,
            'workspace-return-to-preview': !isPreview && canReturnToPreview,
          }"
          type="button"
          :aria-label="previewLabel"
          :title="previewLabel"
          :data-guide-control="isPreview ? undefined : 'editor-preview'"
          @click="emit('toggle-preview')"
        >
          <WorkspaceIcon :name="isPreview ? 'back' : 'cursor'" />
          <span>{{ previewLabel }}</span>
        </button>
      </Teleport>
      <button
        v-if="!isPreview && !mainEdit"
        ref="websitePreviewButton"
        type="button"
        class="workspace-button workspace-icon-button workspace-preview-button"
        aria-label="Preview"
        title="Preview"
        data-guide-control="website-preview"
        @click="emit('preview-website')"
      >
        <WorkspaceIcon name="preview" />
      </button>
      <details
        v-show="compactToolbar && !isPreview"
        ref="actionsMenu"
        class="workspace-more"
        @keydown.esc.stop="closeActions"
      >
        <summary ref="actionsSummary" class="workspace-button" aria-label="More editor actions">
          More
        </summary>
        <div ref="actionsContent" class="workspace-more-options" />
      </details>
    </div>
  </header>
</template>
