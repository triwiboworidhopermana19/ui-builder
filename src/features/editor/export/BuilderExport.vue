<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, shallowRef, toRef, useTemplateRef } from 'vue'
import type { BuilderProject } from '@ui-builder/project-preset'
import type { EditorExportAdapter } from './export-adapters'
import { useBuilderExport } from './useBuilderExport'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import ExportProjectChecks from './ExportProjectChecks.vue'
import { checkProject, type ProjectCheck, type RepairPageDestination } from './project-checks'
import type { ViewportDevice } from '../canvas/viewport-devices'
import { highlightGuideControl, type ExportGuideControl } from '../editor-guide'

const props = defineProps<{
  project: BuilderProject
  adapters?: readonly EditorExportAdapter[]
  pageId: string
  device: ViewportDevice
  repairPageDestination: RepairPageDestination
}>()

const emit = defineEmits<{ locate: [issue: ProjectCheck] }>()
const dialog = useTemplateRef('dialog')
const exportAction = useTemplateRef('exportAction')

const { bundle, downloadBundle, feedback, formats, preparing, prepare, reset, target } =
  useBuilderExport(toRef(props, 'project'), toRef(props, 'adapters'))

const issues = shallowRef<ProjectCheck[]>([])
const checking = ref(false)
const checksFailed = ref(false)
const checkMessage = ref('')
let scan: AbortController | undefined

function stopChecks() {
  scan?.abort()
  scan = undefined
  checking.value = false
}

async function runChecks() {
  stopChecks()
  const current = new AbortController()
  scan = current
  checking.value = true
  checksFailed.value = false
  try {
    const result = await checkProject(props.project, current.signal)

    if (scan === current) {
      issues.value = result
    }
  } catch {
    if (scan === current) {
      checksFailed.value = true
    }
  } finally {
    if (scan === current) {
      stopChecks()
    }
  }
}

onBeforeUnmount(stopChecks)

function open() {
  if (!formats.value.some(({ id }) => id === target.value)) {
    target.value = formats.value[0]?.id ?? 'html'
  }

  reset()
  checkMessage.value = ''
  dialog.value?.showModal()
  return runChecks()
}

async function openProjectChecks() {
  void open()
  await nextTick()
  highlightGuideControl(
    dialog.value?.querySelector<HTMLElement>('[data-guide-control="project-checks"]'),
  )
}

async function focusExportControl(control: ExportGuideControl) {
  if (!dialog.value?.open) {
    if (bundle.value) {
      dialog.value?.showModal()
    } else {
      await open()
    }
  }

  await nextTick()
  const target = dialog.value?.querySelector<HTMLElement>(`[data-guide-control="${control}"]`)
  highlightGuideControl(target ?? exportAction.value)
}

defineExpose({ openProjectChecks, focusExportControl })

function locate(issue: ProjectCheck) {
  dialog.value?.close()
  emit('locate', issue)
}

const repairDestination: RepairPageDestination = (issue, pageId) => {
  if (checking.value || preparing.value || !props.repairPageDestination(issue, pageId)) {
    return false
  }

  checkMessage.value = 'Destination updated.'
  void runChecks()

  return true
}

async function submit() {
  if (checking.value) {
    return
  }

  if (bundle.value) {
    if (await downloadBundle()) {
      dialog.value?.close()
    }

    return
  }

  await prepare({ pageId: props.pageId, device: props.device })
}
</script>

<template>
  <button
    class="workspace-button workspace-icon-button"
    type="button"
    aria-label="Export"
    title="Export"
    data-guide-control="export-project"
    @click="open"
  >
    <WorkspaceIcon name="export" />
    <span class="workspace-file-label">Export</span>
  </button>
  <Teleport to="body">
    <dialog
      ref="dialog"
      aria-labelledby="builder-export-heading"
      class="m-auto max-h-[calc(100dvh-2rem)] w-125 max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-edge bg-white p-5 text-ink shadow-xl backdrop:bg-black/35"
      @cancel="preparing && $event.preventDefault()"
      @close="stopChecks"
    >
      <form class="grid gap-4" @submit.prevent="submit">
        <h2 id="builder-export-heading" class="m-0 text-lg font-semibold">Export project</h2>
        <ExportProjectChecks
          v-if="!bundle"
          :checking="checking"
          :failed="checksFailed"
          :issues="issues"
          :pages="project.pages"
          :message="checkMessage"
          :repair-disabled="preparing"
          :repair-destination="repairDestination"
          @locate="locate"
        />
        <fieldset v-if="!bundle" class="m-0 grid gap-2 border-0 p-0" :disabled="preparing">
          <legend class="sr-only">Export format</legend>
          <label
            v-for="format in formats"
            :key="format.id"
            class="flex cursor-pointer items-start gap-3 rounded-lg border border-edge p-3"
          >
            <input v-model="target" type="radio" name="export-format" :value="format.id" />
            <span class="grid gap-1">
              <span class="text-sm font-semibold">{{ format.label }}</span>
              <span class="text-xs leading-normal text-muted">{{ format.detail }}</span>
            </span>
          </label>
        </fieldset>
        <section v-else class="grid gap-2" aria-label="Export report">
          <p class="m-0 text-sm font-semibold">{{ bundle.label }} ready</p>
          <p v-if="!bundle.notices.length" class="m-0 text-sm text-muted">
            The ZIP includes all pages and packaged assets.
          </p>
          <ul
            v-else
            class="m-0 max-h-52 overflow-y-auto rounded-lg border border-edge pl-7 pr-3 py-2 text-xs leading-normal"
          >
            <li
              v-for="item in bundle.notices"
              :key="`${item.page}:${item.layer}:${item.message}`"
              class="py-1"
            >
              <strong>{{ item.page }} · {{ item.layer }}</strong> — {{ item.message }}
            </li>
          </ul>
          <div
            v-if="bundle.verification"
            class="grid gap-1 rounded-lg border border-edge bg-control p-3"
          >
            <p class="m-0 text-sm font-semibold">Verify the export</p>
            <p class="m-0 text-xs text-muted">{{ bundle.verification }}</p>
          </div>
        </section>
        <p v-if="feedback" class="m-0 text-sm text-danger" role="alert">{{ feedback }}</p>
        <p v-if="preparing" class="m-0 text-sm text-muted" role="status">
          {{ bundle ? 'Creating ZIP…' : 'Preparing export…' }}
        </p>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            class="toolbar-button"
            :disabled="preparing"
            @click="bundle ? (bundle = undefined) : dialog?.close()"
          >
            {{ bundle ? 'Back' : 'Close' }}
          </button>
          <button
            ref="exportAction"
            type="submit"
            class="toolbar-button bg-accent text-white enabled:hover:bg-accent"
            :disabled="preparing || checking"
            :data-guide-control="bundle ? 'download-export' : 'prepare-export'"
          >
            {{ bundle ? 'Download ZIP' : 'Prepare export' }}
          </button>
        </div>
      </form>
    </dialog>
  </Teleport>
</template>
