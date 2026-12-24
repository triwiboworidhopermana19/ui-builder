<script setup lang="ts">
import {
  containerLayoutLabels,
  isContainerLayout,
  maxContainerSpacing,
  type ContainerStyle,
} from '@ui-builder/project-preset/containerStyle'
import { layerAlignments, maxLayerPixels, type LayerAppearance } from '@ui-builder/core/layerStyle'
import LayerSpacingField from './LayerSpacingField.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  appearance: LayerAppearance
  layout?: ContainerStyle['layout']
  rowGap?: number
  showContainerLayout: boolean
}>()

const emit = defineEmits<{
  change: [changes: LayerAppearance]
  changeLayout: [layout: ContainerStyle['layout']]
}>()

const alignIcons = {
  stretch: 'alignStretch',
  start: 'alignStart',
  center: 'alignCenter',
  end: 'alignEnd',
} as const

function changeLayout(event: Event) {
  const { value } = event.currentTarget as HTMLSelectElement

  if (isContainerLayout(value)) {
    emit('changeLayout', value)
  }
}

function changeNumber(event: Event, previous: number | undefined, apply: (value: number) => void) {
  const input = event.currentTarget as HTMLInputElement

  if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
    apply(input.valueAsNumber)
  } else {
    input.value = previous === undefined ? '' : String(previous)
  }
}

function changeWidthUnit(event: Event) {
  const unit = (event.currentTarget as HTMLSelectElement).value

  if (unit !== 'px' && unit !== '%') {
    emit('change', { width: null })
    return
  }

  const current = props.appearance.width
  const defaultWidth = unit === 'px' ? 320 : 100
  const value = current?.unit === unit ? current.value : defaultWidth

  emit('change', { width: { unit, value } })
}

function changeWidth(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const current = props.appearance.width

  if (!input.value) {
    emit('change', { width: null })
  } else {
    changeNumber(event, current?.value, (value) =>
      emit('change', { width: { unit: current?.unit ?? 'px', value } }),
    )
  }
}

function changeHeight(event: Event) {
  const input = event.currentTarget as HTMLInputElement

  if (!input.value) {
    emit('change', { height: null })
  } else {
    changeNumber(event, props.appearance.height ?? undefined, (height) =>
      emit('change', { height }),
    )
  }
}

function changeRowGap(event: Event) {
  const input = event.currentTarget as HTMLInputElement

  if (!input.value && input.validity.valid) {
    emit('change', { rowGap: undefined })
  } else {
    changeNumber(event, props.rowGap, (rowGap) => emit('change', { rowGap }))
  }
}
</script>

<template>
  <section class="style-section style-compact-section" aria-labelledby="layer-layout">
    <h3 id="layer-layout" class="style-section-label">Layout</h3>
    <div class="style-section-content">
      <label v-if="layout && showContainerLayout" class="style-field">
        Container layout
        <span class="style-input">
          <select :value="layout" @change="changeLayout">
            <option v-for="(label, mode) in containerLayoutLabels" :key="mode" :value="mode">
              {{ label }}
            </option>
          </select>
        </span>
      </label>
      <label v-if="layout === 'product'" class="style-field">
        Vertical gap
        <span class="style-input">
          <input
            type="number"
            min="0"
            :max="maxContainerSpacing"
            step="any"
            :placeholder="appearance.rowGap?.toString() ?? 'Default'"
            :value="rowGap ?? ''"
            @change="changeRowGap"
          />
          <span>px</span>
        </span>
      </label>
      <div class="style-pair">
        <div class="style-field">
          <label for="layer-width">Width</label>
          <div class="style-input">
            <input
              id="layer-width"
              type="number"
              min="1"
              :max="appearance.width?.unit === '%' ? 100 : maxLayerPixels"
              step="any"
              placeholder="Auto"
              :value="appearance.width?.value"
              @change="changeWidth"
            />
            <select
              aria-label="Width unit"
              :value="appearance.width?.unit ?? ''"
              @change="changeWidthUnit"
            >
              <option value="">Auto</option>
              <option value="px">px</option>
              <option value="%">%</option>
            </select>
          </div>
        </div>
        <label class="style-field">
          Min height
          <span class="style-input">
            <input
              type="number"
              min="1"
              :max="maxLayerPixels"
              step="any"
              placeholder="Auto"
              :value="appearance.height ?? ''"
              @change="changeHeight"
            />
            <span>px</span>
          </span>
        </label>
      </div>
      <div class="style-pair">
        <LayerSpacingField
          label="Margin"
          :value="appearance.margin"
          @change="emit('change', { margin: $event })"
        />
        <LayerSpacingField
          :label="layout ? 'Outer padding' : 'Padding'"
          :value="appearance.padding"
          @change="emit('change', { padding: $event })"
        />
      </div>
      <div class="style-field">
        <span>Horizontal alignment</span>
        <div class="style-segmented style-alignment" role="group" aria-label="Horizontal alignment">
          <button
            v-for="option in layerAlignments"
            :key="option"
            type="button"
            :aria-label="`Align ${option}`"
            :aria-pressed="(appearance.alignment ?? 'stretch') === option"
            :title="option"
            @click="emit('change', { alignment: option })"
          >
            <WorkspaceIcon :name="alignIcons[option]" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
