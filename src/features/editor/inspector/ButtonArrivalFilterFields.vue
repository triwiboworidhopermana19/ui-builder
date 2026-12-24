<script setup lang="ts">
import { computed } from 'vue'
import { arrivalFilters } from '@ui-builder/project-preset/arrivalFilters'
import type { ButtonAction } from '@ui-builder/core/pageActions'
import type { ArrivalFilter } from '@ui-builder/core/pageArrival'
import type { BuilderPage } from '@ui-builder/project-preset'

type FilterOption = ReturnType<typeof arrivalFilters>[number]
type PageAction = Extract<ButtonAction, { kind: 'page' }>

const props = defineProps<{ action: PageAction; page?: BuilderPage }>()
const emit = defineEmits<{ change: [action: PageAction] }>()

const options = computed(() => (props.page ? arrivalFilters(props.page.nodes) : []))

const filter = computed<ArrivalFilter | undefined>(() => {
  const { filter, collection } = props.action

  if (filter || collection === undefined) {
    return filter
  }

  const categoryFilter = options.value.find(({ key }) => key === 'category')

  return (
    categoryFilter && { target: categoryFilter.target, key: categoryFilter.key, value: collection }
  )
})

function filterId(filter: Pick<ArrivalFilter, 'key' | 'target'>) {
  return `${filter.key}:${filter.target}`
}

const selectedId = computed(() => (filter.value ? filterId(filter.value) : ''))
const selected = computed(() => options.value.find((entry) => filterId(entry) === selectedId.value))

const missingValue = computed(() => {
  const startingValue = filter.value?.value
  const values = selected.value?.options

  return (
    startingValue !== undefined && values && !values.some(({ value }) => value === startingValue)
  )
})

function updateFilter(option: FilterOption | undefined, value: string) {
  const filter = option && { target: option.target, key: option.key, value }
  const { target, activeOn } = props.action
  emit('change', { kind: 'page', target, activeOn, filter })
}

function selectFilter(event: Event) {
  const id = (event.currentTarget as HTMLSelectElement).value
  const option = options.value.find((entry) => filterId(entry) === id)
  updateFilter(option, option?.options?.[0]?.value ?? '')
}

function selectValue(event: Event) {
  const input = event.currentTarget as HTMLInputElement | HTMLSelectElement
  updateFilter(selected.value, input.value)
}
</script>

<template>
  <label v-if="options.length || filter" class="style-field">
    Filter on arrival
    <span class="style-input">
      <select :value="selectedId" @change="selectFilter">
        <option value="">Use page default</option>
        <option v-if="filter && !selected" :value="selectedId">Missing filter</option>
        <option v-for="option in options" :key="filterId(option)" :value="filterId(option)">
          {{ option.label }}
        </option>
      </select>
    </span>
  </label>
  <label v-if="selected" class="style-field">
    Starting value
    <span class="style-input">
      <select v-if="selected.options" :value="filter?.value" @change="selectValue">
        <option v-if="filter && missingValue" :value="filter.value">
          Missing value · {{ filter.value }}
        </option>
        <option v-for="option in selected.options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
      <input v-else type="text" maxlength="256" :value="filter?.value" @change="selectValue" />
    </span>
  </label>
</template>
