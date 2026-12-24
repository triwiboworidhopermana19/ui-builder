<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { LayerStyleScope } from '@ui-builder/core/layerStyle'

const scopeLabels = {
  base: 'All sizes',
  mobile: 'Mobile only',
  wide: 'Tablet & Desktop',
} satisfies Record<LayerStyleScope, string>

defineProps<{ hasOverrides: boolean }>()
const scope = defineModel<LayerStyleScope>('scope', { required: true })
const emit = defineEmits<{ reset: [] }>()
const select = useTemplateRef('select')

function focus() {
  select.value?.focus()
}

defineExpose({ focus })
</script>

<template>
  <div class="style-scope flex items-end gap-2">
    <label class="style-field flex-1">
      Apply styles to
      <span class="style-input">
        <select ref="select" v-model="scope" data-guide-control="layer-style-scope">
          <option v-for="(label, option) in scopeLabels" :key="option" :value="option">
            {{ label }}
          </option>
        </select>
      </span>
    </label>
    <button
      v-if="scope !== 'base' && hasOverrides"
      class="toolbar-button shrink-0"
      type="button"
      title="Use All sizes styles for this screen size"
      @click="emit('reset')"
    >
      Reset all
    </button>
  </div>
</template>
