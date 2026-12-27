<script setup lang="ts">
import { computed, inject, nextTick, ref, useId, watch } from 'vue'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import { tableDateFiltersKey, tableSearchKey } from '../table-scope'
import { useDashboard } from '../dashboard-scope'
import { conversion } from '@ui-builder/dashboard/dashboardData'
import {
  numericValue,
  parseTableRows,
  selectTableColumns,
  splitTableColumns,
  tableDateColumnIndex,
  tableDatePredicate,
  tableRecordDetail,
  tableSearchColumnIndexes,
  tableSortOptions,
  tableStatusColumn,
  tableStatusKey,
  tableStatusOptions,
  tableStatusTone,
} from '@ui-builder/dashboard/analyticsData'
import RecordDetailsDialog from './RecordDetailsDialog.vue'

const props = withDefaults(
  defineProps<{
    text: string
    description?: string
    dataRows?: string
    compact?: boolean
    bareData?: boolean
    dashboardTable?: BlockProps['dashboardTable']
    tableStatusFilters?: boolean
    tableSearchColumns?: string
    tableRowDetails?: boolean
    tableDetailColumns?: string
    tableSummaryColumnCount?: BlockProps['tableSummaryColumnCount']
    tableDetailColumnCount?: BlockProps['tableDetailColumnCount']
    tableWideSummaryField?: string
  }>(),
  { dataRows: '', tableStatusFilters: true },
)

const captionId = useId()
const isoDate = /^\d{4}-\d{2}-\d{2}$/
const recordCards = computed(() => props.bareData && props.dashboardTable === 'manual')

const dashboard = useDashboard()
const linked = computed(() => props.dashboardTable === 'channels' && dashboard?.value)

const localQuery = ref('')
const query = inject(tableSearchKey, localQuery)
const dateFilters = inject(tableDateFiltersKey)

const sourceData = computed(() => {
  const scope = linked.value

  if (!scope) {
    return parseTableRows(props.dataRows)
  }

  const rows = scope.channels.value.map(([label, { sessions, orders }]) => [
    label,
    String(sessions),
    String(orders),
    conversion(sessions, orders)?.toFixed(2) ?? '',
  ])

  return { headers: ['Channel', 'Sessions', 'Orders', 'Conversion %'], rows }
})

const rowDetailsEnabled = computed(() => recordCards.value && props.tableRowDetails)
const detailColumns = computed(() =>
  splitTableColumns(sourceData.value.headers, props.tableDetailColumns ?? ''),
)
const data = computed(() =>
  rowDetailsEnabled.value
    ? selectTableColumns(sourceData.value, detailColumns.value.list)
    : sourceData.value,
)

const tableDateFilters = computed(() =>
  Array.from(dateFilters?.entries() ?? []).filter(
    ([, filter]) => tableDateColumnIndex(data.value.headers, filter.column) >= 0,
  ),
)

const rowPositions = computed(() => new Map(data.value.rows.map((row, index) => [row, index])))
const recordDetails = ref<InstanceType<typeof RecordDetailsDialog>>()

function showRecord(row: string[], trigger: HTMLButtonElement) {
  const index = rowPositions.value.get(row)

  if (index === undefined) {
    return
  }

  const { headers, rows } = sourceData.value

  void recordDetails.value?.open(
    tableRecordDetail(headers, rows[index], detailColumns.value, props.tableWideSummaryField),
    trigger,
  )
}

const statusColumn = computed(() =>
  recordCards.value ? tableStatusColumn(data.value.headers) : -1,
)
const statusOptions = computed(() =>
  props.tableStatusFilters ? tableStatusOptions(data.value.rows, statusColumn.value) : [],
)

const selectedStatus = ref('')
const statusFilters = ref<HTMLElement>()
const tableGrid = ref<HTMLElement>()

async function clearFilters() {
  selectedStatus.value = ''
  query.value = ''
  for (const [id, filter] of tableDateFilters.value) {
    dateFilters?.set(id, { ...filter, from: '', through: '' })
  }

  await nextTick()

  const sortControls = tableGrid.value?.querySelectorAll<HTMLElement>(
    '.record-sort select, .data-table-sort',
  )
  const focusTarget =
    statusFilters.value?.querySelector('button') ??
    Array.from(sortControls ?? []).find((control) => control.getClientRects().length)
  focusTarget?.focus()
}

watch(statusOptions, (options) => {
  if (!options.some(({ value }) => value === selectedStatus.value)) {
    selectedStatus.value = ''
  }
})

const filteredRows = computed(() => {
  const needle = query.value.trim().toLowerCase()

  const datePredicates = tableDateFilters.value.map(([, filter]) =>
    tableDatePredicate(data.value.headers, filter),
  )
  const rows = data.value.rows.filter(
    (row) =>
      datePredicates.every((matches) => matches(row)) &&
      (!selectedStatus.value ||
        tableStatusKey(row[statusColumn.value] ?? '') === selectedStatus.value),
  )

  if (!needle) {
    return rows
  }

  if (props.tableSearchColumns?.trim()) {
    const indexes = tableSearchColumnIndexes(data.value.headers, props.tableSearchColumns)
    return rows.filter((row) => indexes.some((index) => row[index]?.toLowerCase().includes(needle)))
  }

  return linked.value
    ? rows.filter(([label]) => label.toLowerCase().includes(needle))
    : rows.filter((row) => row.some((cell) => cell.toLowerCase().includes(needle)))
})

const sort = ref<{ column: number; direction: 'ascending' | 'descending' }>()
const sortOptions = computed(() => tableSortOptions(data.value.headers))
const sortChoice = computed({
  get: () => (sort.value ? `${sort.value.column}:${sort.value.direction}` : ''),
  set: (value: string) => {
    sort.value = sortOptions.value.find((option) => option.value === value)
  },
})

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

function isMissing(cell: string) {
  return !cell || cell === '—'
}

const numericColumns = computed(() => {
  const { headers, rows } = data.value

  return headers.map(
    (_, column) =>
      rows.every((row) => isMissing(row[column]) || numericValue(row[column]) !== undefined) &&
      rows.some((row) => !isMissing(row[column])),
  )
})

const primaryColumn = computed(() => {
  const { headers } = data.value

  return headers.length > 1 && headers[0].trim().toLowerCase() === 'id' ? 1 : 0
})

function sortBy(column: number) {
  const isAscending = sort.value?.column === column && sort.value.direction === 'ascending'

  sort.value = { column, direction: isAscending ? 'descending' : 'ascending' }
}

function sortMark(column: number) {
  if (sort.value?.column !== column) {
    return '↕'
  }

  return sort.value.direction === 'ascending' ? '↑' : '↓'
}

const sortedRows = computed(() => {
  const rows = filteredRows.value

  if (!sort.value || sort.value.column >= data.value.headers.length) {
    return rows
  }

  const { column, direction } = sort.value
  const multiplier = direction === 'ascending' ? 1 : -1
  const numeric = numericColumns.value[column]

  return [...rows].sort((left, right) => {
    const a = left[column]
    const b = right[column]

    if (isMissing(a) || isMissing(b)) {
      return Number(isMissing(a)) - Number(isMissing(b))
    }

    const distance = numeric ? Number(a) - Number(b) : collator.compare(a, b)

    return distance * multiplier
  })
})

const emptyMessage = computed(() => {
  if (data.value.rows.length) {
    return 'No table rows match your filters.'
  }

  if (linked.value) {
    return 'No channels match this view.'
  }

  if (query.value.trim()) {
    return 'No table rows match your search.'
  }

  return 'No table rows. Enter column headings on the first line and data below.'
})
</script>

<template>
  <figure
    class="data-table"
    :class="compact || bareData ? 'm-0 min-w-0' : 'analytics-panel'"
    :data-record-cards="recordCards ? '' : undefined"
  >
    <figcaption :id="captionId" :class="compact || bareData ? 'sr-only' : 'mb-4'">
      <span class="block font-semibold [overflow-wrap:anywhere]">{{ text || 'Data table' }}</span>
      <span v-if="description" class="mt-1 block text-sm text-muted [overflow-wrap:anywhere]">{{
        description
      }}</span>
    </figcaption>

    <label v-if="linked && !bareData" class="dashboard-table-search dashboard-table-search-inline">
      <span class="sr-only">Search channels</span>
      <input v-model="query" type="search" placeholder="Search channels" />
    </label>
    <p v-if="tableDateFilters.length" class="table-date-result-count" role="status">
      {{ filteredRows.length }} {{ filteredRows.length === 1 ? 'result' : 'results' }}
    </p>
    <div
      v-if="statusOptions.length"
      ref="statusFilters"
      class="record-status-filters"
      role="group"
      aria-label="Filter by status"
    >
      <button
        v-for="{ value, label } in statusOptions"
        :key="value"
        type="button"
        :aria-label="value ? undefined : 'All statuses'"
        :aria-pressed="selectedStatus === value"
        @click="selectedStatus = value"
      >
        {{ label }}
      </button>
    </div>
    <div
      v-if="sortedRows.length"
      ref="tableGrid"
      class="data-table-grid"
      role="region"
      :aria-labelledby="captionId"
    >
      <label v-if="recordCards" class="record-sort">
        <span>Sort by</span>
        <select v-model="sortChoice">
          <option value="">Original order</option>
          <option v-for="{ value, label } in sortOptions" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>
      <table role="table" :aria-labelledby="captionId">
        <thead role="rowgroup">
          <tr role="row">
            <th
              v-for="(header, column) in data.headers"
              :key="column"
              role="columnheader"
              scope="col"
              :data-numeric="numericColumns[column] ? '' : undefined"
              :aria-sort="sort?.column === column ? sort.direction : undefined"
            >
              <span v-if="recordCards" class="record-column-name">{{ header }}</span>
              <button
                type="button"
                class="data-table-sort"
                :title="column === 0 ? header : undefined"
                @click="sortBy(column)"
              >
                <span>{{ header }}</span>
                <span class="data-table-sort-mark" aria-hidden="true">{{ sortMark(column) }}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr v-for="(row, rowIndex) in sortedRows" :key="rowIndex" role="row">
            <td
              v-for="(cell, column) in row"
              :key="column"
              :data-primary="column === primaryColumn ? '' : undefined"
              :data-numeric="numericColumns[column] ? '' : undefined"
              :data-date="isoDate.test(cell) ? '' : undefined"
              :data-record-status="column === statusColumn ? '' : undefined"
            >
              <span
                v-if="recordCards"
                :data-column-label="data.headers[column]"
                aria-hidden="true"
              ></span>
              <button
                v-if="rowDetailsEnabled && column === 0"
                type="button"
                class="record-details-trigger"
                aria-haspopup="dialog"
                @click="showRecord(row, $event.currentTarget as HTMLButtonElement)"
              >
                {{ cell || 'View details' }} <span aria-hidden="true">›</span>
              </button>
              <span
                v-else-if="column === statusColumn && cell.trim()"
                :data-status-tone="tableStatusTone(cell)"
                >{{ cell }}</span
              >
              <template v-else>{{ cell }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else-if="recordCards && data.rows.length" class="data-table-empty record-filter-empty">
      <p role="status">No table rows match your filters.</p>
      <button type="button" @click="clearFilters">Clear filters</button>
    </div>
    <p v-else class="data-table-empty" role="status">{{ emptyMessage }}</p>
    <RecordDetailsDialog
      v-if="rowDetailsEnabled"
      ref="recordDetails"
      :summary-columns="tableSummaryColumnCount"
      :detail-columns="tableDetailColumnCount"
    />
  </figure>
</template>
