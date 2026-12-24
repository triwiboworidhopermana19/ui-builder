<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue'
import RecordEditorDialog from './RecordEditorDialog.vue'
import WorkbookImport from './WorkbookImport.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import { useRecordEditorDraft } from './useRecordEditorDraft'

const props = withDefaults(defineProps<{ source: string; kind?: 'table' | 'chart' | 'list' }>(), {
  kind: 'table',
})

const emit = defineEmits<{ save: [source: string] }>()

const {
  data,
  columns,
  records,
  error,
  resetDraft,
  ensureColumns,
  appendRecord,
  removeColumn,
  pasteCells,
  importRows,
  saveDraft,
} = useRecordEditorDraft(
  () => props.source,
  () => props.kind,
)

const editorLabels = {
  table: {
    title: 'Table data',
    edit: 'Edit table data',
    row: 'record',
    instructions:
      'Paste an Excel range into a cell. To include column names, paste into a column header.',
  },
  chart: {
    title: 'Chart data',
    edit: 'Edit chart data',
    row: 'record',
    instructions:
      'Paste Label and Value columns into the grid or onto Add record, or upload an Excel worksheet.',
  },
  list: {
    title: 'List items',
    edit: 'Edit list items',
    row: 'item',
    instructions: 'Enter one item per row, or paste a single column onto Add item.',
  },
}

const labels = computed(() => editorLabels[props.kind])
const rowLabel = computed(() =>
  data.value.rows.length === 1 ? labels.value.row : labels.value.row + 's',
)

const dialog = useTemplateRef<InstanceType<typeof RecordEditorDialog>>('dialog')
const table = useTemplateRef<HTMLTableElement>('table')

function open() {
  resetDraft()
  dialog.value?.open()
}

async function addColumn() {
  ensureColumns(columns.value.length + 1)
  await nextTick()
  table.value?.querySelector<HTMLInputElement>('thead th:nth-last-child(2) input')?.focus()
}

async function addRecord() {
  appendRecord()
  await nextTick()
  table.value?.querySelector<HTMLElement>('tbody tr:last-child :is(input, textarea)')?.focus()
}

function save() {
  const result = saveDraft()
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
    <span class="text-xs text-muted">
      {{ data.rows.length }} {{ rowLabel }}
      <template v-if="kind === 'table'">
        · {{ data.headers.length }} {{ data.headers.length === 1 ? 'column' : 'columns' }}
      </template>
    </span>
    <button type="button" class="toolbar-button text-sm font-semibold" @click="open">
      {{ labels.edit }}
    </button>
  </div>

  <RecordEditorDialog
    ref="dialog"
    :class="{ 'table-data-dialog': kind === 'table' }"
    :title="labels.title"
    @save="save"
    @input="error = ''"
  >
    <template #actions>
      <div class="flex flex-wrap gap-2">
        <button
          v-if="kind === 'table'"
          type="button"
          class="toolbar-button flex items-center gap-1 text-sm"
          autofocus
          @click="addColumn"
        >
          <WorkspaceIcon name="plus" /> Add column
        </button>
        <button
          type="button"
          class="toolbar-button flex items-center gap-1 text-sm"
          :disabled="columns.length === 0"
          :autofocus="kind !== 'table'"
          @click="addRecord"
          @paste="pasteCells($event, records.length, 0, true)"
        >
          <WorkspaceIcon name="plus" /> {{ kind === 'list' ? 'Add item' : 'Add record' }}
        </button>
      </div>
    </template>
    <template #import>
      <WorkbookImport v-if="kind !== 'list'" :kind="kind" :apply-rows="importRows" />
    </template>
    <p class="m-0 text-xs text-muted">
      {{ labels.instructions }}
    </p>
    <div v-if="columns.length" class="dashboard-data-scroll">
      <table ref="table" class="dashboard-data-table editable-data-table">
        <thead>
          <tr>
            <th scope="col" class="editable-data-row-number">#</th>
            <th v-for="(column, index) in columns" :key="column.id" scope="col">
              <div v-if="kind === 'table'" class="flex items-center gap-1">
                <input
                  v-model="column.label"
                  :aria-label="`Column ${index + 1} name`"
                  :placeholder="`Column ${index + 1}`"
                  type="text"
                  @paste="pasteCells($event, -1, index)"
                />
                <button
                  type="button"
                  class="dashboard-data-remove"
                  :aria-label="`Remove column ${index + 1}`"
                  @click="removeColumn(index)"
                >
                  <WorkspaceIcon name="close" />
                </button>
              </div>
              <template v-else>{{ column.label }}</template>
            </th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(record, index) in records" :key="record.id">
            <th scope="row" class="editable-data-row-number">{{ index + 1 }}</th>
            <td v-for="(column, columnIndex) in columns" :key="column.id">
              <textarea
                v-if="kind === 'table'"
                v-model="record.cells[columnIndex]"
                :aria-label="`${column.label || `Column ${columnIndex + 1}`}, record ${index + 1}`"
                rows="1"
                @paste="pasteCells($event, index, columnIndex)"
              ></textarea>
              <input
                v-else
                v-model="record.cells[columnIndex]"
                :aria-label="`${column.label}, row ${index + 1}`"
                type="text"
                :inputmode="kind === 'chart' && columnIndex === 1 ? 'decimal' : undefined"
                @paste="pasteCells($event, index, columnIndex)"
              />
            </td>
            <td>
              <button
                type="button"
                class="dashboard-data-remove"
                :aria-label="`Remove record ${index + 1}`"
                @click="records.splice(index, 1)"
              >
                <WorkspaceIcon name="trash" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="!records.length" class="m-0 p-3 text-sm text-muted">
        {{ kind === 'list' ? 'Add an item to get started.' : 'Add a record to enter data.' }}
      </p>
    </div>
    <button
      v-else
      type="button"
      class="toolbar-button py-4 text-left text-sm"
      @click="addColumn"
      @paste="pasteCells($event, -1, 0, true)"
    >
      Paste an Excel range with headers here, or click to add a column.
    </button>
    <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
  </RecordEditorDialog>
</template>
