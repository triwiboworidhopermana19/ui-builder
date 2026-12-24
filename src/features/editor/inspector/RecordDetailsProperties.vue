<script setup lang="ts">
import { computed } from 'vue'
import { parseTableRows, splitTableColumns } from '@ui-builder/dashboard/analyticsData'
import {
  componentDefinitions,
  type BlockProps,
  type ComponentField,
} from '@ui-builder/project-preset/componentDefinitions'
import BuilderBlockField from './BuilderBlockField.vue'

const props = defineProps<{ settings: BlockProps & Record<string, unknown> }>()

const emit = defineEmits<{
  change: [key: ComponentField['key'], value: string | boolean]
  blur: []
}>()

const columnFields = componentDefinitions.dataTable.fields.filter(
  ({ section }) => section === 'Appearance',
)

const summaryFields = computed(() => {
  const { headers } = parseTableRows(props.settings.dataRows ?? '')
  const { list } = splitTableColumns(headers, props.settings.tableDetailColumns ?? '')

  return [
    ...new Set(
      list
        .slice(1)
        .map((index) => headers[index])
        .filter(Boolean),
    ),
  ]
})

const wideField = computed(() => {
  const selected = props.settings.tableWideSummaryField ?? ''

  return summaryFields.value.includes(selected) ? selected : ''
})

function columnSetting(key: string) {
  const value = props.settings[key]

  return typeof value === 'string' || typeof value === 'boolean' ? value : undefined
}
</script>

<template>
  <section class="inspector-sections style-section" aria-label="Row details layout">
    <h3 class="m-0 px-3 pt-3 text-xs font-semibold">Row details layout</h3>
    <div class="style-section-content">
      <BuilderBlockField
        v-for="field in columnFields"
        :key="field.key"
        :field="field"
        :value="columnSetting(field.key)"
        @change="emit('change', field.key, $event)"
        @blur="emit('blur')"
      />
      <label
        v-if="summaryFields.length && settings.tableSummaryColumnCount !== '1'"
        class="style-field"
      >
        Full-width summary field
        <select
          :value="wideField"
          class="w-full min-w-0 rounded-[0.4rem] border border-field-edge bg-white px-[0.65rem] py-2 font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          @change="
            emit('change', 'tableWideSummaryField', ($event.target as HTMLSelectElement).value)
          "
          @blur="emit('blur')"
        >
          <option value="">None</option>
          <option v-for="field in summaryFields" :key="field" :value="field">{{ field }}</option>
        </select>
      </label>
    </div>
  </section>
</template>
