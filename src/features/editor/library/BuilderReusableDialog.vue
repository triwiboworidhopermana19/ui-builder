<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

const props = defineProps<{ save: (name: string) => string | undefined }>()

const dialog = useTemplateRef('dialog')
const nameInput = useTemplateRef('nameInput')
const name = ref('')
const error = ref('')

function open(initialName: string) {
  name.value = initialName.slice(0, 80)
  error.value = ''
  dialog.value?.showModal()
  nameInput.value?.select()
}

function submit() {
  error.value = props.save(name.value) ?? ''

  if (error.value) {
    return
  }

  dialog.value?.close()
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="save-reusable-heading"
    class="m-auto w-100 max-w-[calc(100%-2rem)] rounded-xl border border-edge bg-white p-5 text-ink backdrop:bg-black/35"
  >
    <form class="grid gap-4" @submit.prevent="submit">
      <h2 id="save-reusable-heading" class="m-0 text-lg font-semibold">Save as component</h2>
      <p class="m-0 text-sm text-muted">
        The selected layer becomes the first linked copy. Add more from Reuse → Components.
      </p>
      <label class="grid gap-1 text-sm font-semibold">
        Component name
        <input
          ref="nameInput"
          v-model="name"
          class="style-input px-2 py-1.5"
          maxlength="80"
          required
          autofocus
        />
      </label>
      <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="toolbar-button" @click="dialog?.close()">Cancel</button>
        <button type="submit" class="toolbar-button" :disabled="!name.trim()">
          Save component
        </button>
      </div>
    </form>
  </dialog>
</template>
