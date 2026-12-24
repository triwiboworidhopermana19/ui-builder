<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

const props = defineProps<{ exampleId: string; editorUrl: URL }>()
const dialog = useTemplateRef('dialog')
const launch = useTemplateRef('launch')
const started = ref(false)
const session = ref(0)
const needsServer = ref(false)

const source = computed(() => {
  const url = new URL(props.editorUrl)
  url.searchParams.set('example', props.exampleId)

  return url.href
})

function openEditor() {
  if (location.protocol === 'file:') {
    needsServer.value = true

    return
  }

  started.value = true
  dialog.value?.showModal()
}
</script>

<template>
  <button
    ref="launch"
    class="docs-editor-launch"
    type="button"
    aria-haspopup="dialog"
    @click="openEditor"
  >
    Try in Builder
  </button>
  <dialog
    ref="dialog"
    class="docs-editor-dialog"
    aria-label="UI Builder playground"
    @close="launch?.focus()"
  >
    <div class="docs-editor-shell">
      <header class="docs-editor-header">
        <h2>UI Builder playground</h2>
        <div class="docs-editor-actions">
          <button type="button" @click="session++">Reset example</button>
          <button type="button" autofocus @click="dialog?.close()">Close editor</button>
        </div>
      </header>
      <iframe
        v-if="started"
        :key="session"
        class="docs-editor-frame"
        title="Builder workspace"
        :src="source"
      />
    </div>
  </dialog>
  <p v-if="needsServer" class="docs-editor-server-note" role="status">
    Serve this folder over HTTP to open the editor. From the extracted folder, run
    <code>python3 -m http.server 8080 --bind 127.0.0.1</code>
    and open <a href="http://127.0.0.1:8080">localhost:8080</a>.
  </p>
</template>
