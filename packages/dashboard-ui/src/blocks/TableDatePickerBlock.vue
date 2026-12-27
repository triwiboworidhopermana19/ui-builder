<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  calendarDate,
  tableDateCutoff,
  tableDateOptions,
} from '@ui-builder/dashboard/analyticsData'
import { useTableDateFilter } from '../table-scope'

const props = defineProps<{
  text: string
  dateFilterTimeZone?: string
  dateFilterStatuses?: string
  dateFilterLabel?: string
  dateFilterStartsNextWeek?: boolean
  dateFilterWeeklyPresets?: boolean
}>()

const filter = useTableDateFilter()
const mode = ref('any')
const options = computed(() => tableDateOptions(props.dateFilterWeeklyPresets))
const draft = ref('')

function apply(through: string, from = calendarDate(props.dateFilterTimeZone)) {
  if (filter) {
    filter.value = {
      column: props.text || 'Date',
      from,
      through,
      statuses: props.dateFilterStatuses ?? '',
    }
  }
}

function selectMode() {
  if (mode.value === 'custom') {
    draft.value = filter?.value?.through ?? ''
    return
  }

  const today = calendarDate(props.dateFilterTimeZone)
  apply(tableDateCutoff(today, mode.value), today)
}

function applyDate() {
  if (draft.value) {
    apply(draft.value)
  }
}

watch(
  () => [
    props.text,
    props.dateFilterTimeZone,
    props.dateFilterStatuses,
    props.dateFilterStartsNextWeek,
    props.dateFilterWeeklyPresets,
  ],
  () => {
    mode.value = props.dateFilterStartsNextWeek ? 'week' : 'any'
    selectMode()
  },
  { immediate: true },
)

watch(
  () => filter?.value,
  (value) => {
    if (value && !value.through) {
      mode.value = 'any'
      draft.value = ''
    }
  },
)
</script>

<template>
  <div class="table-date-filter">
    <label>
      <span>{{ dateFilterLabel || 'Date range' }}</span>
      <select v-model="mode" :disabled="!filter" @change="selectMode">
        <option v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </label>
    <div v-if="mode === 'custom'" class="table-date-filter-custom">
      <label>
        <span>{{ text || 'Date' }}</span>
        <input v-model="draft" type="date" @keydown.enter.prevent="applyDate" />
      </label>
      <button class="table-date-apply" type="button" :disabled="!draft" @click="applyDate">
        Apply date
      </button>
    </div>
  </div>
</template>
