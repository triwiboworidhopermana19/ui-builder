<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { maxCustomCssLength, parseCustomCss } from '@ui-builder/core/customCss'
import type { LayerAppearance, LayerStyle, LayerStyleScope } from '@ui-builder/core/layerStyle'

const props = defineProps<{ layerStyle?: LayerStyle; scope: LayerStyleScope }>()
const emit = defineEmits<{ change: [scope: LayerStyleScope, changes: LayerAppearance] }>()

const source = computed(
  () => props.layerStyle?.[props.scope]?.customCss ?? props.layerStyle?.base?.customCss ?? '',
)

const draft = ref(source.value)

watch([source, () => props.scope], () => (draft.value = source.value))
const dirty = computed(() => draft.value !== source.value)

const error = computed(() => {
  const parsed = parseCustomCss(draft.value)

  if (!parsed.entries) {
    return parsed.error
  }

  const invalid = parsed.entries.find(
    ([property, value]) =>
      !property.startsWith('--') &&
      !CSS.supports(property, value.replace(/!important$/i, '').trimEnd()),
  )

  if (invalid) {
    return `Check the ${invalid[0]} declaration.`
  }

  return undefined
})

function apply() {
  if (!dirty.value || error.value) {
    return
  }

  draft.value = draft.value.trim()

  if (dirty.value) {
    emit('change', props.scope, { customCss: draft.value })
  }
}
</script>

<template>
  <div class="style-section-content">
    <p id="layer-css-help" class="style-help">
      Styles apply to this layer. Enter declarations without a selector.
    </p>
    <textarea
      id="layer-custom-css"
      v-model="draft"
      class="layer-css-source"
      rows="9"
      :maxlength="maxCustomCssLength"
      :aria-invalid="Boolean(error)"
      aria-label="CSS declarations"
      :aria-describedby="error ? 'layer-css-help layer-css-error' : 'layer-css-help'"
      placeholder="border-radius: 12px;&#10;box-shadow: 0 8px 24px #0002;"
      spellcheck="false"
      autocapitalize="off"
    ></textarea>
    <p v-if="error" id="layer-css-error" class="style-help text-danger" role="status">
      {{ error }}
    </p>
    <div class="layer-css-actions">
      <button
        class="toolbar-button"
        type="button"
        :disabled="!dirty || Boolean(error)"
        @click="apply"
      >
        Apply CSS
      </button>
      <button
        v-if="scope !== 'base' && layerStyle?.[scope]?.customCss !== undefined"
        class="style-text-action"
        type="button"
        @click="emit('change', scope, { customCss: undefined })"
      >
        Use CSS for all sizes
      </button>
    </div>
  </div>
</template>
