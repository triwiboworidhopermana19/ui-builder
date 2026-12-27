<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { tableDateRangeError } from '@ui-builder/dashboard/analyticsData'
import { useTableDateFilter } from '../table-scope'

const props = defineProps<{
  text: string
  dateFilterLabel?: string
  dateFilterTimeZone?: string
}>()

const filter = useTableDateFilter()
const from = ref('')
const through = ref('')
const error = ref('')
const errorId = useId()

function setRange(start: string, end: string) {
  if (filter) {
    filter.value = {
      column: props.text || 'Date',
      from: start,
      through: end,
      timeZone: props.dateFilterTimeZone || 'UTC',
      statuses: '',
    }
  }
}

function applyRange() {
  error.value = tableDateRangeError(from.value, through.value)
  if (!error.value) {
    setRange(from.value, through.value)
  }
}

function clearRange() {
  setRange('', '')
}

watch(
  () => [props.text, props.dateFilterTimeZone],
  () => setRange(filter?.value?.from ?? '', filter?.value?.through ?? ''),
  { immediate: true },
)

watch(
  () => filter?.value,
  (value) => {
    if (value && !value.through) {
      from.value = ''
      through.value = ''
      error.value = ''
    }
  },
)
</script>

<template>
  <fieldset class="table-date-filter table-date-range-filter" :disabled="!filter">
    <legend>{{ dateFilterLabel || 'Date range' }}</legend>
    <div class="table-date-range-fields">
      <label>
        <span>Start date</span>
        <input
          v-model="from"
          type="date"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? errorId : undefined"
          @input="error = ''"
          @keydown.enter.prevent="applyRange"
        />
      </label>
      <label>
        <span>End date</span>
        <input
          v-model="through"
          type="date"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? errorId : undefined"
          @input="error = ''"
          @keydown.enter.prevent="applyRange"
        />
      </label>
    </div>
    <p v-if="error" :id="errorId" class="table-date-range-error" role="alert">{{ error }}</p>
    <div class="table-date-range-actions">
      <button class="table-date-apply" type="button" @click="applyRange">Apply</button>
      <button class="table-date-clear" type="button" @click="clearRange">Clear</button>
    </div>
  </fieldset>
</template>
