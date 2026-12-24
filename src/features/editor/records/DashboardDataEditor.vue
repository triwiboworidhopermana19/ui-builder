<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { parseSpreadsheetPaste } from '@ui-builder/dashboard/analyticsData'
import {
  dashboardCountsFit,
  readDashboardRows,
  readPastedDashboardRows,
} from '@ui-builder/dashboard/dashboardData'
import { saveDashboardDraft, type DashboardRecordDraft } from './record-editor-data'
import RecordEditorDialog from './RecordEditorDialog.vue'
import WorkbookImport from './WorkbookImport.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ source: string }>()
const emit = defineEmits<{ save: [source: string] }>()
const dialog = useTemplateRef<InstanceType<typeof RecordEditorDialog>>('dialog')
const recordsTable = useTemplateRef<HTMLTableElement>('recordsTable')

const records = computed(() => readDashboardRows(props.source))

const draft = ref<(DashboardRecordDraft & { id: number })[]>([])
const error = ref('')
const status = ref('')
let nextId = 0

function openEditor() {
  draft.value = records.value.map((record) => ({ ...record, id: nextId++ }))
  clearFeedback()
  dialog.value?.open()
}

async function addRecord() {
  draft.value.push({
    id: nextId++,
    date: draft.value.at(-1)?.date ?? '',
    channel: '',
    sessions: '',
    orders: '',
  })
  await nextTick()
  const row = recordsTable.value?.querySelector('tbody tr:last-child')
  const inputs = row?.querySelectorAll('input')
  const target = inputs?.[0]?.value ? inputs[1] : inputs?.[0]
  target?.focus()
}

function clearFeedback() {
  error.value = ''
  status.value = ''
}

function removeRecord(index: number) {
  draft.value.splice(index, 1)
  clearFeedback()
}

function pasteRecords(event: ClipboardEvent, firstRow = draft.value.length) {
  const source = event.clipboardData?.getData('text/plain') ?? ''

  if (!/[\t\r\n]/.test(source)) {
    return
  }

  event.preventDefault()
  applyRecords(parseSpreadsheetPaste(source), 'pasted', firstRow)
}

function applyRecords(
  rows: string[][],
  action: 'pasted' | 'imported',
  firstRow = draft.value.length,
) {
  clearFeedback()
  const result = readPastedDashboardRows(rows)
  if ('error' in result) {
    error.value = result.error

    return false
  }

  const pasted = result.records.map((record, index) => ({
    ...record,
    id: draft.value[firstRow + index]?.id ?? nextId++,
  }))

  const nextDraft = [
    ...draft.value.slice(0, firstRow),
    ...pasted,
    ...draft.value.slice(firstRow + pasted.length),
  ]
  if (
    !dashboardCountsFit(
      nextDraft.map((record) => ({
        ...record,
        sessions: Number(record.sessions),
        orders: Number(record.orders),
      })),
    )
  ) {
    error.value = 'The combined Sessions or Orders total exceeds the safe whole-number limit.'

    return false
  }

  draft.value = nextDraft
  status.value = `${pasted.length} ${pasted.length === 1 ? 'record' : 'records'} ${action}.`

  return true
}

function saveRecords() {
  const result = saveDashboardDraft(draft.value, records.value)
  if ('error' in result) {
    error.value = result.error

    return
  }

  if (result.changed) {
    emit('save', result.source)
  }

  dialog.value?.close()
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <span class="text-xs text-muted"
      >{{ records.length }} {{ records.length === 1 ? 'record' : 'records' }}</span
    >
    <button type="button" class="toolbar-button text-sm font-semibold" @click="openEditor">
      Edit analytics data
    </button>
  </div>

  <RecordEditorDialog
    ref="dialog"
    title="Analytics data"
    @save="saveRecords"
    @input="clearFeedback"
  >
    <template #actions>
      <button
        type="button"
        class="toolbar-button flex items-center gap-1 text-sm"
        autofocus
        @click="addRecord"
        @paste="pasteRecords($event)"
      >
        <WorkspaceIcon name="plus" /> Add record
      </button>
    </template>
    <template #import>
      <WorkbookImport kind="analytics" :apply-rows="(rows) => applyRecords(rows, 'imported')" />
    </template>
    <p class="m-0 text-xs text-muted">
      Copy Date, Channel, Sessions, and Orders from Excel. Paste into a row to replace records, or
      focus Add record and paste to append.
    </p>
    <div v-if="draft.length" class="dashboard-data-scroll">
      <table ref="recordsTable" class="dashboard-data-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Channel</th>
            <th scope="col">Sessions</th>
            <th scope="col">Orders</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(record, index) in draft"
            :key="record.id"
            @paste="pasteRecords($event, index)"
          >
            <td>
              <input
                v-model="record.date"
                :aria-label="`Date, record ${index + 1}`"
                type="date"
                min="0001-01-01"
                max="9999-12-31"
                required
              />
            </td>
            <td>
              <input
                v-model="record.channel"
                :aria-label="`Channel, record ${index + 1}`"
                type="text"
                pattern="[^\u007c]+"
                title="Channel names cannot contain a vertical bar"
                required
              />
            </td>
            <td>
              <input
                v-model="record.sessions"
                :aria-label="`Sessions, record ${index + 1}`"
                type="number"
                inputmode="numeric"
                min="0"
                :max="Number.MAX_SAFE_INTEGER"
                step="1"
                required
              />
            </td>
            <td>
              <input
                v-model="record.orders"
                :aria-label="`Orders, record ${index + 1}`"
                type="number"
                inputmode="numeric"
                min="0"
                :max="Number.MAX_SAFE_INTEGER"
                step="1"
                required
              />
            </td>
            <td>
              <button
                type="button"
                class="dashboard-data-remove"
                :aria-label="`Remove record ${index + 1}`"
                @click="removeRecord(index)"
              >
                <WorkspaceIcon name="trash" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="my-0 rounded-lg bg-control p-4 text-sm text-muted">No analytics records.</p>
    <p v-if="status" role="status" class="m-0 text-xs text-muted">{{ status }}</p>
    <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
  </RecordEditorDialog>
</template>
