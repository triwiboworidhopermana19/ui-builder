<script setup lang="ts">
import { computed } from 'vue'
import { maxLayerPixels, spacingEdges, type LayerSpacing } from '@ui-builder/core/layerStyle'

const props = defineProps<{ label: string; value?: LayerSpacing | null }>()
const emit = defineEmits<{ change: [value: LayerSpacing | null] }>()

const uniformValue = computed(() => {
  const spacing = props.value

  return spacing && spacingEdges.every((edge) => spacing[edge] === spacing.top) ? spacing.top : ''
})

function change(event: Event, edge?: (typeof spacingEdges)[number]) {
  const input = event.currentTarget as HTMLInputElement
  const number = input.value === '' ? 0 : input.valueAsNumber
  if (!input.validity.valid || !Number.isFinite(number)) {
    input.value = String(edge ? (props.value?.[edge] ?? 0) : uniformValue.value)

    return
  }
  if (edge) {
    const spacing = props.value ?? { top: 0, right: 0, bottom: 0, left: 0 }
    emit('change', { ...spacing, [edge]: number })
  } else {
    emit(
      'change',
      input.value ? { top: number, right: number, bottom: number, left: number } : null,
    )
  }
}
</script>

<template>
  <div class="style-field">
    <span>{{ label }}</span>
    <div class="style-spacing-control">
      <label class="style-input">
        <input
          type="number"
          :aria-label="`${label} on all sides`"
          :placeholder="value && uniformValue === '' ? 'Mixed' : 'Default'"
          min="0"
          :max="maxLayerPixels"
          step="any"
          :value="uniformValue"
          @change="change($event)"
        />
        <span>px</span>
      </label>
      <details class="style-spacing-edges">
        <summary
          :aria-label="`Set ${label.toLowerCase()} per side`"
          :title="`Set ${label.toLowerCase()} per side`"
        >
          ⋯
        </summary>
        <div class="style-pair style-spacing-options">
          <label v-for="edge in spacingEdges" :key="edge" class="style-field capitalize">
            {{ edge }}
            <span class="style-input">
              <input
                type="number"
                :aria-label="`${label} ${edge}`"
                min="0"
                :max="maxLayerPixels"
                step="any"
                :value="value?.[edge] ?? 0"
                @change="change($event, edge)"
              />
            </span>
          </label>
        </div>
      </details>
    </div>
  </div>
</template>
