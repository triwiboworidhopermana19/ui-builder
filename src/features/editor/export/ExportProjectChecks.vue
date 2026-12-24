<script setup lang="ts">
import { nextTick, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import type { BuilderPage } from '@ui-builder/project-preset'
import type { ProjectCheck, RepairPageDestination } from './project-checks'

const props = defineProps<{
  checking: boolean
  failed: boolean
  issues: ProjectCheck[]
  pages: BuilderPage[]
  message: string
  repairDisabled: boolean
  repairDestination: RepairPageDestination
}>()

const emit = defineEmits<{ locate: [issue: ProjectCheck] }>()
const headingId = useId()
const heading = useTemplateRef('heading')
const region = useTemplateRef('region')
const repairIssue = shallowRef<ProjectCheck>()
const destination = ref('')
const repairError = ref('')
let repairButton: HTMLButtonElement | undefined
const labels = { navigation: 'Broken navigation', image: 'Missing image', empty: 'Empty page' }

function actionLabel({ layerName, pageName }: ProjectCheck) {
  return layerName ? `Go to ${layerName} on ${pageName}` : `Go to ${pageName}`
}

function clearRepair() {
  repairIssue.value = undefined
  destination.value = ''
  repairError.value = ''
  repairButton = undefined
}

watch(() => props.issues, clearRepair)

async function openRepair(issue: ProjectCheck, event: MouseEvent) {
  clearRepair()
  repairIssue.value = issue
  repairButton = event.currentTarget as HTMLButtonElement
  await nextTick()
  region.value?.querySelector('select')?.focus()
}

async function cancelRepair() {
  const button = repairButton
  clearRepair()
  await nextTick()
  button?.focus()
}

async function saveRepair() {
  if (!repairIssue.value || !destination.value || props.repairDisabled) {
    return
  }
  if (!props.repairDestination(repairIssue.value, destination.value)) {
    repairError.value =
      'This destination could not be updated. Reopen Project checks and try again.'

    return
  }

  clearRepair()
  await nextTick()
  heading.value?.focus()
}
</script>

<template>
  <section
    ref="region"
    class="grid gap-2 rounded-lg border border-edge bg-control p-3"
    :aria-labelledby="headingId"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3
        :id="headingId"
        ref="heading"
        tabindex="-1"
        data-guide-control="project-checks"
        class="m-0 text-sm font-semibold"
      >
        Project checks
      </h3>
      <p
        v-if="!checking && !failed && issues.length"
        class="m-0 text-xs font-semibold text-muted"
        role="status"
      >
        {{ issues.length }} {{ issues.length === 1 ? 'warning' : 'warnings' }}
      </p>
    </div>
    <p v-if="message" class="m-0 text-xs font-medium text-accent" role="status">{{ message }}</p>
    <p v-if="checking" class="m-0 text-xs text-muted" role="status">
      Checking pages and local images…
    </p>
    <p v-else-if="failed" class="m-0 text-xs text-muted" role="status">
      Checks couldn’t finish. Reopen Export to try again.
    </p>
    <p v-else-if="!issues.length" class="m-0 text-xs text-muted" role="status">No issues found.</p>
    <ul v-else class="m-0 grid max-h-64 list-none gap-2 overflow-y-auto p-0">
      <li
        v-for="issue in issues"
        :key="`${issue.kind}:${issue.pageId}:${issue.layerId}:${issue.message}`"
        class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-md border border-edge bg-white p-2 text-xs"
      >
        <div class="min-w-0">
          <p class="m-0 font-semibold">{{ labels[issue.kind] }}</p>
          <p class="mt-0.5 mb-0 wrap-anywhere font-medium">
            {{ issue.pageName }}{{ issue.layerName ? ` · ${issue.layerName}` : '' }}
          </p>
          <p class="mt-0.5 mb-0 wrap-anywhere leading-normal text-muted">{{ issue.message }}</p>
        </div>
        <div class="grid justify-items-end gap-1">
          <button
            v-if="issue.kind === 'navigation' && issue.code === 'page-target'"
            type="button"
            class="toolbar-button text-accent"
            :disabled="repairDisabled"
            :aria-expanded="repairIssue === issue"
            :aria-label="`Fix destination for ${issue.layerName} on ${issue.pageName}`"
            @click="openRepair(issue, $event)"
          >
            Fix destination
          </button>
          <button
            type="button"
            class="toolbar-button"
            :aria-label="actionLabel(issue)"
            @click="emit('locate', issue)"
          >
            {{ issue.layerId ? 'Go to layer' : 'Go to page' }}
          </button>
        </div>
        <div
          v-if="repairIssue === issue"
          class="col-span-full grid gap-2 border-t border-edge pt-2"
        >
          <label class="grid gap-1 text-xs font-semibold">
            Destination
            <select
              v-model="destination"
              class="min-w-0 rounded-md border border-edge bg-white p-2 text-sm font-normal"
            >
              <option value="" disabled>Choose a page</option>
              <option v-for="page in pages" :key="page.id" :value="page.id">
                {{ page.name }} · /{{ page.slug }}
              </option>
            </select>
          </label>
          <p v-if="repairError" class="m-0 text-danger" role="alert">{{ repairError }}</p>
          <div class="flex flex-wrap justify-end gap-1.5">
            <button type="button" class="toolbar-button" @click="cancelRepair">Cancel</button>
            <button
              type="button"
              class="toolbar-button bg-accent text-white disabled:opacity-50"
              :disabled="!destination || repairDisabled"
              @click="saveRepair"
            >
              Save destination
            </button>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>
