<script setup lang="ts">
import { ref, useId, useTemplateRef } from 'vue'

defineProps<{ title: string; saveLabel?: string }>()
const emit = defineEmits<{ save: []; input: [] }>()
const titleId = useId()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const visible = ref(false)

defineExpose({
  open: () => {
    dialog.value?.showModal()
    visible.value = true
  },
  close: () => dialog.value?.close(),
})
</script>

<template>
  <dialog
    ref="dialog"
    class="dashboard-data-dialog"
    :aria-labelledby="titleId"
    @close="visible = false"
  >
    <form class="dashboard-data-form" @submit.prevent="emit('save')" @input="emit('input')">
      <header class="dashboard-data-actions">
        <h3 :id="titleId" class="m-0 text-base font-semibold">{{ title }}</h3>
        <slot name="actions" />
      </header>
      <slot v-if="visible" name="import" />
      <slot />
      <footer class="dashboard-data-actions dashboard-data-footer">
        <button type="button" class="toolbar-button text-sm" @click="dialog?.close()">
          Cancel
        </button>
        <button type="submit" class="workspace-button dashboard-data-save text-sm font-semibold">
          {{ saveLabel ?? 'Save data' }}
        </button>
      </footer>
    </form>
  </dialog>
</template>
