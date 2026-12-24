<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import {
  findWorkbookStart,
  normalizeWorkbook,
  workbookFileSizeError,
  workbookRows,
  type NormalizedWorkbookSheet,
  type WorkbookImportKind,
} from './workbook-import'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ kind: WorkbookImportKind; applyRows: (rows: string[][]) => boolean }>()
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const filename = ref('')
const workbook = shallowRef<NormalizedWorkbookSheet[]>([])
const activeIndex = ref(0)
const firstRow = ref<number | string>(1)
const pending = ref(false)
const error = ref('')

const sheet = computed(() => workbook.value[activeIndex.value])
const sheetNames = { analytics: 'Analytics Data', table: 'Data Table', chart: 'Chart Data' }
let request = 0

watch(sheet, (next) => {
  firstRow.value = next ? findWorkbookStart(next, props.kind) : 1
})

async function readFile(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const file = input.files?.[0]

  if (!file) {
    return
  }

  input.value = ''
  const current = ++request
  filename.value = file.name
  workbook.value = []
  activeIndex.value = 0
  error.value = ''
  pending.value = false

  if (!/\.xlsx$/i.test(file.name)) {
    error.value = 'Choose an Excel workbook with an .xlsx extension.'

    return
  }

  const sizeError = workbookFileSizeError(file.size)
  if (sizeError) {
    error.value = sizeError

    return
  }

  pending.value = true
  try {
    const { default: readWorkbook } = await import('read-excel-file/browser')
    const decodedSheets = await readWorkbook(file, { trim: false })

    if (current !== request) {
      return
    }
    if (!decodedSheets.length) {
      error.value = 'This workbook has no worksheets.'

      return
    }

    const sheets = normalizeWorkbook(decodedSheets)
    activeIndex.value = Math.max(
      0,
      sheets.findIndex(({ sheet }) => sheet.toLowerCase() === sheetNames[props.kind].toLowerCase()),
    )
    workbook.value = sheets
  } catch (cause) {
    if (current === request) {
      error.value =
        cause instanceof Error && cause.message
          ? cause.message
          : 'Could not read this workbook. Try an .xlsx file that opens in Excel.'
    }
  } finally {
    if (current === request) {
      pending.value = false
    }
  }
}

function importSheet() {
  const start = Number(firstRow.value)
  if (!sheet.value || !Number.isInteger(start) || start < 1 || start > sheet.value.data.length) {
    error.value = 'Choose a row within the worksheet.'

    return
  }

  const rows = workbookRows(sheet.value, start)
  if (!rows.length) {
    error.value = 'No data was found at or below that row.'

    return
  }
  if (!props.applyRows(rows)) {
    return
  }

  workbook.value = []
  filename.value = ''
}
</script>

<template>
  <div class="workbook-import">
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="toolbar-button flex items-center gap-1 text-sm"
        @click="fileInput?.click()"
      >
        <WorkspaceIcon name="import" /> Upload Excel
      </button>
      <input
        ref="fileInput"
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        aria-label="Excel workbook"
        hidden
        @change="readFile"
      />
      <span v-if="filename" class="min-w-0 break-all text-xs text-muted">{{ filename }}</span>
      <span v-if="pending" class="text-xs text-muted" role="status">Reading workbook…</span>
    </div>
    <div v-if="sheet" class="workbook-import-options">
      <label class="workbook-import-field">
        Worksheet
        <select v-model.number="activeIndex" @change="error = ''">
          <option v-for="(entry, index) in workbook" :key="index" :value="index">
            {{ entry.sheet }}
          </option>
        </select>
      </label>
      <label class="workbook-import-field">
        {{ kind === 'table' ? 'Header row' : 'Start row' }}
        <input
          v-model.number="firstRow"
          type="number"
          min="1"
          :max="Math.max(1, sheet.data.length)"
          step="1"
          inputmode="numeric"
          autocomplete="off"
          @keydown.enter.prevent="importSheet"
        />
      </label>
      <button type="button" class="toolbar-button text-sm font-semibold" @click="importSheet">
        {{ kind === 'analytics' ? 'Append rows' : 'Replace draft' }}
      </button>
    </div>
    <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
  </div>
</template>
