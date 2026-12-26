<script setup lang="ts">
import {
  layerFontWeights,
  layerTextAlignments,
  layerTextWrapOptions,
  type LayerAppearance,
} from '@ui-builder/core/layerStyle'

import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  appearance: LayerAppearance
  expanded: boolean
  heading?: boolean
  textWrap?: LayerAppearance['textWrap']
}>()

const emit = defineEmits<{ change: [changes: LayerAppearance] }>()
const textWrapLabels = { wrap: 'Wrap', ellipsis: 'Single line with ellipsis' } as const

function changeNumber(event: Event, previous: number | undefined, apply: (value: number) => void) {
  const input = event.currentTarget as HTMLInputElement

  if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
    apply(input.valueAsNumber)
  } else {
    input.value = previous === undefined ? '' : String(previous)
  }
}

function changeFontSize(event: Event) {
  const input = event.currentTarget as HTMLInputElement

  if (!input.value) {
    emit('change', { fontSize: null })
  } else {
    changeNumber(event, props.appearance.fontSize ?? undefined, (fontSize) =>
      emit('change', { fontSize }),
    )
  }
}

function changeFontWeight(event: Event) {
  const value = Number((event.currentTarget as HTMLSelectElement).value)
  emit('change', { fontWeight: layerFontWeights.find((weight) => weight === value) ?? null })
}

function changeTextAlign(event: Event) {
  const value = (event.currentTarget as HTMLSelectElement).value
  emit('change', {
    textAlign: layerTextAlignments.find((alignment) => alignment === value) ?? null,
  })
}

function changeTextWrap(event: Event) {
  const { value } = event.currentTarget as HTMLSelectElement
  emit('change', { textWrap: layerTextWrapOptions.find((option) => option === value) })
}
</script>

<template>
  <details class="style-section" :open="expanded">
    <summary>Typography <WorkspaceIcon name="chevron" /></summary>
    <div class="style-section-content style-pair">
      <label v-if="heading" class="style-field col-span-full">
        Text wrapping
        <span class="style-input">
          <select :value="textWrap ?? ''" @change="changeTextWrap">
            <option value="">Default</option>
            <option v-for="option in layerTextWrapOptions" :key="option" :value="option">
              {{ textWrapLabels[option] }}
            </option>
          </select>
        </span>
      </label>
      <label class="style-field">
        Font size
        <span class="style-input">
          <input
            type="number"
            data-guide-control="layer-font-size"
            :value="appearance.fontSize ?? ''"
            placeholder="Default"
            min="1"
            max="256"
            step="any"
            @change="changeFontSize"
          />
          <span>px</span>
        </span>
      </label>
      <label class="style-field">
        Weight
        <span class="style-input">
          <select :value="appearance.fontWeight ?? ''" @change="changeFontWeight">
            <option value="">Default</option>
            <option v-for="weight in layerFontWeights" :key="weight" :value="weight">
              {{ weight }}
            </option>
          </select>
        </span>
      </label>
      <label class="style-field">
        Text alignment
        <span class="style-input">
          <select :value="appearance.textAlign ?? ''" @change="changeTextAlign">
            <option value="">Default</option>
            <option v-for="alignment in layerTextAlignments" :key="alignment" :value="alignment">
              {{ alignment }}
            </option>
          </select>
        </span>
      </label>
      <div class="style-field">
        <label for="layer-text-color">Text color</label>
        <div class="style-input style-color-control">
          <input
            id="layer-text-color"
            type="color"
            :value="appearance.textColor ?? '#111827'"
            @change="
              emit('change', { textColor: ($event.currentTarget as HTMLInputElement).value })
            "
          />
          <button
            v-if="appearance.textColor"
            class="style-text-action"
            type="button"
            aria-label="Reset text color"
            @click="emit('change', { textColor: null })"
          >
            Clear
          </button>
          <span v-else>Default</span>
        </div>
      </div>
    </div>
  </details>
</template>
