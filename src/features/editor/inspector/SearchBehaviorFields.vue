<script setup lang="ts">
import { computed } from 'vue'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import type { LayoutNode } from '@ui-builder/core/layout'

type SearchSettings = Pick<Partial<BlockProps>, 'searchDelay' | 'searchTarget'>
type SearchTarget = { value: string; label: string }

const props = defineProps<{ settings: SearchSettings; nodes: LayoutNode[] }>()
const emit = defineEmits<{ change: [settings: SearchSettings] }>()

const defaultDelay = 250
const delay = computed(() => props.settings.searchDelay ?? defaultDelay)
const targets = computed(() => searchTargets(props.nodes))

const hasTarget = computed(() =>
  targets.value.some(({ value }) => value === props.settings.searchTarget),
)

function searchTargets(nodes: LayoutNode[]): SearchTarget[] {
  return nodes.flatMap((node) => {
    if (node.type !== 'container') {
      return []
    }

    const children = searchTargets(node.children)
    const { layout, text } = node.props

    if (layout !== 'catalog' && layout !== 'tablePanel') {
      return children
    }

    const fallbackLabel = layout === 'catalog' ? 'Catalog' : 'Data table'

    return [{ value: node.id, label: node.name || text || fallbackLabel }, ...children]
  })
}

function changeTarget(event: Event) {
  const select = event.currentTarget as HTMLSelectElement
  emit('change', { searchTarget: select.value })
}

function changeDelay(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  if (input.validity.valid && Number.isInteger(input.valueAsNumber)) {
    emit('change', { searchDelay: input.valueAsNumber })
  } else {
    input.value = String(delay.value)
  }
}
</script>

<template>
  <label class="style-field">
    Search target
    <span class="style-input">
      <select :value="settings.searchTarget ?? ''" @change="changeTarget">
        <option value="">Automatic</option>
        <option v-if="settings.searchTarget && !hasTarget" :value="settings.searchTarget">
          Missing search target
        </option>
        <option v-for="target in targets" :key="target.value" :value="target.value">
          {{ target.label }}
        </option>
      </select>
    </span>
  </label>
  <label class="style-field">
    Debounce (ms)
    <span class="style-input">
      <input
        type="number"
        min="0"
        max="2000"
        step="1"
        required
        :value="delay"
        @change="changeDelay"
        @keydown.enter.prevent="($event.currentTarget as HTMLInputElement).blur()"
      />
    </span>
    <span class="style-help">Use 0 for instant results. Enter skips the delay.</span>
  </label>
</template>
