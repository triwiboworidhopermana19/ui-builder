<script setup lang="ts">
import { computed } from 'vue'
import { normalizeImageSource } from '@ui-builder/project-preset/componentDefinitions'
import type { EditorField } from '../builder-extensions'
import StoreIconPicker from './StoreIconPicker.vue'

const props = defineProps<{ field: EditorField; value?: string | boolean }>()
const emit = defineEmits<{ change: [value: string | boolean]; blur: [] }>()
const id = computed(() => `component-${props.field.key}`)

const value = computed({
  get: () => String(props.value ?? props.field.defaultValue),
  set: (value: string) => emit('change', value),
})

const fieldClass =
  'w-full min-w-0 rounded-[0.4rem] border border-field-edge bg-white px-[0.65rem] py-2 font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function changeImageSource(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const source = normalizeImageSource(input.value)
  if (source === undefined) {
    input.setCustomValidity('Enter an HTTP or HTTPS URL, or a path starting with a single slash.')
    input.reportValidity()

    return
  }

  input.value = source
  emit('change', source)
}
</script>

<template>
  <label
    v-if="field.control === 'toggle'"
    class="flex items-center gap-2 text-xs font-medium text-muted"
    :for="id"
  >
    <input
      :id="id"
      :checked="(props.value ?? field.defaultValue) === true"
      class="accent-accent"
      type="checkbox"
      @change="emit('change', ($event.currentTarget as HTMLInputElement).checked)"
      @blur="emit('blur')"
    />
    {{ field.label }}
  </label>
  <StoreIconPicker
    v-else-if="field.control === 'icon'"
    :label="field.label"
    :value="value"
    :allow-empty="field.key === 'buttonIcon'"
    @change="emit('change', $event)"
  />
  <label v-else class="style-field" :for="id">
    {{ field.label }}
    <select
      v-if="field.control === 'select'"
      :id="id"
      v-model="value"
      :class="fieldClass"
      @blur="emit('blur')"
    >
      <option v-for="option in field.options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
    <span v-else-if="field.control === 'color'" class="style-input style-color-control">
      <input
        :id="id"
        type="color"
        :value="value"
        @change="value = ($event.currentTarget as HTMLInputElement).value"
      />
      <span>{{ value.toUpperCase() }}</span>
    </span>
    <textarea
      v-else-if="field.control === 'textarea'"
      :id="id"
      v-model="value"
      :class="fieldClass"
      class="resize-y"
      rows="3"
      @blur="emit('blur')"
    ></textarea>
    <input
      v-else-if="field.control === 'image-source'"
      :id="id"
      :value="value"
      :class="fieldClass"
      type="text"
      inputmode="url"
      @input="($event.currentTarget as HTMLInputElement).setCustomValidity('')"
      @change="changeImageSource"
    />
    <input v-else :id="id" v-model="value" :class="fieldClass" type="text" @blur="emit('blur')" />
  </label>
</template>
