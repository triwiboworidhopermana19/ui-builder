<script setup lang="ts">
import { computed, useId } from 'vue'
import type { LayoutNode } from '@ui-builder/core/layout'
import { collectSectionTargets } from './section-targets'

const props = defineProps<{ nodes: LayoutNode[]; value?: string }>()
const emit = defineEmits<{ change: [anchor: string] }>()
const inputId = useId()
const helpId = useId()

const targets = computed(() => collectSectionTargets(props.nodes))
const anchor = computed(() => props.value?.trim() ?? '')
const selectedTarget = computed(() => targets.value.get(anchor.value))
const missing = computed(() => Boolean(anchor.value && !selectedTarget.value))

const status = computed(() => {
  if (missing.value) {
    return `No section uses #${anchor.value}.`
  }
  if ((selectedTarget.value?.count ?? 0) > 1) {
    return `More than one section uses #${anchor.value}. The link opens the first one.`
  }

  return undefined
})

function changeTarget(event: Event) {
  emit('change', (event.currentTarget as HTMLSelectElement).value)
}
</script>

<template>
  <div class="style-field">
    <label :for="inputId">Target section</label>
    <span class="style-input">
      <select :id="inputId" :value="anchor" :aria-describedby="helpId" @change="changeTarget">
        <option value="">Choose a section</option>
        <option v-if="missing" :value="anchor">Missing · #{{ anchor }}</option>
        <option v-for="[id, section] in targets" :key="id" :value="id">
          {{ section.name ? `${section.name} · #${id}` : `#${id}` }}
        </option>
      </select>
    </span>
    <div :id="helpId" class="style-help grid gap-1">
      <p v-if="status" class="m-0 wrap-anywhere">{{ status }}</p>
      <p class="m-0">Set a destination’s anchor ID under Container settings → Page structure.</p>
    </div>
  </div>
</template>
