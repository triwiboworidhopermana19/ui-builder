<script setup lang="ts">
import { maxContainerSpacing, type ContainerProps } from '@ui-builder/project-preset/containerStyle'

const spacingKeys = ['gap', 'padding'] as const
type SpacingKey = (typeof spacingKeys)[number]
type ContainerSpacing = Pick<ContainerProps, SpacingKey>

const props = withDefaults(defineProps<{ settings: ContainerSpacing; paddingLabel?: string }>(), {
  paddingLabel: 'Content padding',
})
const emit = defineEmits<{ change: [spacing: Partial<ContainerSpacing>] }>()

function changeSpacing(event: Event, key: SpacingKey) {
  const input = event.currentTarget as HTMLInputElement

  if (!input.validity.valid) {
    input.value = String(props.settings[key])

    return
  }

  emit('change', { [key]: input.valueAsNumber })
}
</script>

<template>
  <div class="style-pair container-spacing">
    <label v-for="key in spacingKeys" :key="key" class="style-field">
      <span>{{ key === 'gap' ? 'Gap' : paddingLabel }}</span>
      <span class="style-input">
        <input
          type="number"
          min="0"
          :max="maxContainerSpacing"
          step="any"
          required
          :value="settings[key]"
          @change="changeSpacing($event, key)"
        />
        <span aria-hidden="true">px</span>
      </span>
    </label>
  </div>
</template>
