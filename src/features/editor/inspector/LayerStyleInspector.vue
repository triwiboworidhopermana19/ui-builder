<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import {
  getLayerAppearanceForScope,
  type LayerAppearance,
  type LayerStyle,
  type LayerStyleScope,
} from '@ui-builder/core/layerStyle'
import LayerGradientEditor from './LayerGradientEditor.vue'
import LayerLayoutControls from './LayerLayoutControls.vue'
import LayerStyleScopeControl from './LayerStyleScopeControl.vue'
import LayerMotionEditor from './LayerMotionEditor.vue'
import LayerOverrideSummary from './LayerOverrideSummary.vue'
import LayerTypographyControls from './LayerTypographyControls.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

import type { ContainerStyle } from '@ui-builder/project-preset/containerStyle'

const props = defineProps<{
  layerStyle?: LayerStyle
  layout?: ContainerStyle['layout']
  heading?: boolean
}>()

const emit = defineEmits<{
  changeLayout: [layout: ContainerStyle['layout']]
  change: [scope: LayerStyleScope, changes: LayerAppearance | undefined]
}>()

const scope = defineModel<LayerStyleScope>('scope', { default: 'base' })
const scopeControl = useTemplateRef('scopeControl')

const appearance = computed(() => getLayerAppearanceForScope(props.layerStyle, scope.value))
const scopedStyle = computed(() => props.layerStyle?.[scope.value])

const opacityDraft = ref<number>()

const opacity = computed(() => opacityDraft.value ?? appearance.value.opacity ?? 100)
const hasOverrides = computed(() => Object.keys(scopedStyle.value ?? {}).length > 0)

function update(changes: LayerAppearance) {
  emit('change', scope.value, changes)
}

async function resetOverrides(property?: keyof LayerAppearance) {
  emit('change', scope.value, property ? { [property]: undefined } : undefined)
  await nextTick()
  scopeControl.value?.focus()
}

function changeScope(next: LayerStyleScope) {
  opacityDraft.value = undefined
  scope.value = next
}

function changeOpacity(event: Event) {
  const input = event.currentTarget as HTMLInputElement

  if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
    update({ opacity: input.valueAsNumber })
  } else {
    input.value = String(appearance.value.opacity ?? 100)
  }

  opacityDraft.value = undefined
}

function toggleGradient(event: Event) {
  const enabled = (event.currentTarget as HTMLInputElement).checked
  update({
    gradient: enabled
      ? {
          angle: 135,
          stops: [
            { color: '#dbeafe', position: 0 },
            { color: '#ede9fe', position: 100 },
          ],
        }
      : null,
  })
}
</script>

<template>
  <div class="inspector-sections">
    <LayerStyleScopeControl
      ref="scopeControl"
      :scope="scope"
      :has-overrides="hasOverrides"
      @update:scope="changeScope"
      @reset="resetOverrides()"
    />

    <LayerOverrideSummary
      v-if="scope !== 'base' && scopedStyle && hasOverrides"
      :scope="scope"
      :overrides="scopedStyle"
      :base="layerStyle?.base"
      @reset="resetOverrides"
    />

    <LayerLayoutControls
      :appearance="appearance"
      :layout="layout"
      :row-gap="scopedStyle?.rowGap"
      :show-container-layout="scope === 'base'"
      @change="update"
      @change-layout="emit('changeLayout', $event)"
    />
    <slot v-if="scope === 'base'" name="container" />

    <LayerTypographyControls
      :appearance="appearance"
      :expanded="!layout"
      :heading="heading"
      :text-wrap="scopedStyle?.textWrap"
      @change="update"
    />

    <details class="style-section">
      <summary>Fill &amp; opacity <WorkspaceIcon name="chevron" /></summary>
      <div class="style-section-content">
        <div class="style-field">
          <label for="layer-opacity">Opacity</label>
          <div class="style-opacity">
            <input
              type="range"
              aria-label="Opacity slider"
              min="0"
              max="100"
              :value="opacity"
              :style="{ '--range-progress': `${opacity}%` }"
              @input="opacityDraft = ($event.currentTarget as HTMLInputElement).valueAsNumber"
              @change="changeOpacity"
            />
            <span class="style-input">
              <input
                id="layer-opacity"
                type="number"
                min="0"
                max="100"
                step="any"
                :value="opacity"
                @change="changeOpacity"
              />
              <span>%</span>
            </span>
          </div>
        </div>
        <div class="style-pair style-fill-controls">
          <div class="style-field">
            <label for="layer-fill">{{ layout ? 'Layer fill' : 'Fill color' }}</label>
            <div class="style-input style-color-control">
              <input
                id="layer-fill"
                type="color"
                :value="appearance.fill ?? '#ffffff'"
                @change="update({ fill: ($event.currentTarget as HTMLInputElement).value })"
              />
              <button
                v-if="appearance.fill"
                class="style-text-action"
                type="button"
                aria-label="Clear fill color"
                @click="update({ fill: null })"
              >
                Clear
              </button>
              <span v-else>None</span>
            </div>
          </div>
          <label class="style-switch">
            Gradient
            <input
              type="checkbox"
              :checked="Boolean(appearance.gradient)"
              @change="toggleGradient"
            />
            <span aria-hidden="true"></span>
          </label>
        </div>
        <LayerGradientEditor
          v-if="appearance.gradient"
          :key="scope"
          :gradient="appearance.gradient"
          @change="update({ gradient: $event })"
        />
      </div>
    </details>

    <LayerMotionEditor :motion="appearance.motion" @change="update({ motion: $event })" />
  </div>
</template>
