<script setup lang="ts">
import { ref, useId, useTemplateRef } from 'vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const dialogId = useId()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const expanded = ref(false)

function openMenu() {
  const drawer = dialog.value

  if (!drawer || drawer.open) {
    return
  }

  drawer.showModal()
  expanded.value = true
}

function closeOnNavigation(event: MouseEvent) {
  if (event.target === dialog.value || (event.target as Element | null)?.closest?.('a[href]')) {
    dialog.value?.close()
  }
}
</script>

<template>
  <button
    type="button"
    class="mobile-navigation-toggle"
    aria-label="Open menu"
    aria-haspopup="dialog"
    :aria-expanded="expanded"
    :aria-controls="dialogId"
    @click="openMenu"
  >
    <WorkspaceIcon name="menu" />
  </button>
  <dialog
    :id="dialogId"
    ref="dialog"
    data-mobile-navigation-drawer
    aria-label="Menu"
    @close="expanded = false"
    @click="closeOnNavigation"
  >
    <div class="mobile-navigation-sheet">
      <div class="mobile-navigation-heading">
        <h2>Menu</h2>
        <button
          type="button"
          class="mobile-navigation-close"
          aria-label="Close menu"
          autofocus
          @click="dialog?.close()"
        >
          <WorkspaceIcon name="close" />
        </button>
      </div>
      <div data-mobile-navigation-links><slot /></div>
    </div>
  </dialog>
</template>
