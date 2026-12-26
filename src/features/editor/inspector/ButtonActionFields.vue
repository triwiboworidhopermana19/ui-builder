<script setup lang="ts">
import { computed, useId } from 'vue'
import type { LayoutNode } from '@ui-builder/core/layout'
import {
  buttonActions,
  safeActionUrl,
  type ButtonAction,
} from '@ui-builder/project-preset/pageActions'
import type { BuilderPage } from '@ui-builder/project-preset'
import { collectSectionTargets } from './section-targets'
import ButtonArrivalFilterFields from './ButtonArrivalFilterFields.vue'

const props = defineProps<{
  node: LayoutNode
  pages: BuilderPage[]
  nodes: LayoutNode[]
  pageName: string
}>()

const emit = defineEmits<{ change: [action: ButtonAction | undefined] }>()

const errorId = useId()
const helpId = useId()
const action = computed(() => props.node.props.action)
const target = computed(() => (action.value && 'target' in action.value ? action.value.target : ''))

const commerceAction = computed(
  () => action.value?.kind === 'openBag' || action.value?.kind === 'checkout',
)

const destinationPage = computed(() => props.pages.find(({ id }) => id === target.value))

const dialogLabel = computed(() =>
  action.value?.kind === 'checkout' ? 'Built-in checkout dialog' : 'Built-in shopping bag dialog',
)

const destinations = computed(() => {
  if (action.value?.kind === 'page' || commerceAction.value) {
    return props.pages.map(({ id, name }) => ({ value: id, label: name }))
  }

  return Array.from(collectSectionTargets(props.nodes), ([value, { name }]) => ({
    value,
    label: `${name || value} · #${value}`,
  }))
})

const hasDestination = computed(() =>
  destinations.value.some(({ value }) => value === target.value),
)

function changeKind(event: Event) {
  const select = event.currentTarget as HTMLSelectElement
  const kind = buttonActions.find(({ value }) => value === select.value)?.value
  if (kind === 'back' || kind === 'openBag' || kind === 'checkout') {
    emit('change', { kind })

    return
  }

  emit('change', kind && { kind, target: '' })
}

function changeTarget(event: Event) {
  const input = event.currentTarget as HTMLInputElement | HTMLSelectElement
  const kind = action.value?.kind

  if (!kind || kind === 'back') {
    return
  }

  const target = input.value.trim()
  if (kind === 'url' && target && !safeActionUrl(target)) {
    input.setCustomValidity('Enter a full HTTP, HTTPS, email, or telephone URL.')
    input.reportValidity()

    return
  }

  emit('change', { kind, target })
}
</script>

<template>
  <label class="style-field">
    On press
    <span class="style-input">
      <select
        :value="action?.kind ?? ''"
        :aria-describedby="commerceAction ? helpId : undefined"
        data-guide-control="button-action"
        @change="changeKind"
      >
        <option value="">None</option>
        <option v-for="item in buttonActions" :key="item.value" :value="item.value">
          {{ item.label }}
        </option>
      </select>
    </span>
  </label>
  <label
    v-if="commerceAction || action?.kind === 'page' || action?.kind === 'section'"
    class="style-field"
  >
    {{ action?.kind === 'section' ? 'Target section' : 'Destination' }}
    <span class="style-input">
      <select :value="target" data-guide-control="button-destination" @change="changeTarget">
        <option value="">{{ commerceAction ? dialogLabel : 'Choose a destination' }}</option>
        <option v-if="target && !hasDestination" :value="target">Missing destination</option>
        <option v-for="item in destinations" :key="item.value" :value="item.value">
          {{ item.label }}
        </option>
      </select>
    </span>
    <span v-if="commerceAction" :id="helpId" class="style-help">
      {{
        target && hasDestination
          ? 'Opens the selected page with the same shopping bag.'
          : `The dialog opens over the current page · ${pageName}.`
      }}
    </span>
  </label>
  <ButtonArrivalFilterFields
    v-if="action?.kind === 'page'"
    :action="action"
    :page="destinationPage"
    @change="emit('change', $event)"
  />
  <label v-else-if="action?.kind === 'url'" class="style-field">
    Destination URL
    <span class="style-input">
      <input
        :key="node.id"
        type="text"
        inputmode="url"
        placeholder="https://example.com"
        :value="target"
        :aria-describedby="errorId"
        @input="($event.currentTarget as HTMLInputElement).setCustomValidity('')"
        @change="changeTarget"
      />
    </span>
    <span :id="errorId" class="style-help">Opens in a new tab.</span>
  </label>
</template>
