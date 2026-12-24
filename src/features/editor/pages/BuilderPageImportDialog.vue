<script setup lang="ts">
import { editorExtensions } from '../builder-extensions'
import { nextTick, ref, shallowRef, useId, useTemplateRef } from 'vue'
import {
  maxProjectImportBytes,
  readProjectJson,
  type BuilderProject,
} from '@ui-builder/project-preset'
import type { ImportedPage } from './useEditorPages'

const props = defineProps<{
  importPage: (source: BuilderProject, pageId: string) => ImportedPage | string
}>()

const emit = defineEmits<{ imported: [id: string]; closed: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const done = useTemplateRef<HTMLButtonElement>('done')
const titleId = useId()
const source = shallowRef<BuilderProject>()
const result = shallowRef<ImportedPage>()
const pageId = ref('')
const error = ref('')
const reading = ref(false)
let readRequest = 0

function open() {
  if (fileInput.value) {
    fileInput.value.value = ''
  }

  dialog.value?.showModal()
}

function close() {
  readRequest++
  source.value = undefined
  result.value = undefined
  pageId.value = ''
  error.value = ''
  reading.value = false
  emit('closed')
}

async function readFile(event: Event) {
  const request = ++readRequest
  source.value = undefined
  pageId.value = ''
  error.value = ''
  reading.value = false
  const file = (event.currentTarget as HTMLInputElement).files?.[0]

  if (!file) {
    return
  }
  if (file.size > maxProjectImportBytes) {
    error.value = 'This project file is too large to import.'

    return
  }

  reading.value = true
  try {
    const imported = readProjectJson(await file.text(), editorExtensions)

    if (request !== readRequest) {
      return
    }
    if (!imported) {
      error.value = 'Choose a valid UI Builder canvas JSON file.'

      return
    }

    source.value = imported.project
    pageId.value = imported.project.homePageId
  } catch {
    if (request === readRequest) {
      error.value = 'The JSON file could not be read.'
    }
  } finally {
    if (request === readRequest) {
      reading.value = false
    }
  }
}

async function submit() {
  if (!source.value || reading.value || result.value || !pageId.value) {
    return
  }

  const imported = props.importPage(source.value, pageId.value)
  if (typeof imported === 'string') {
    error.value = imported

    return
  }

  result.value = imported
  emit('imported', imported.page.id)
  await nextTick()
  done.value?.focus()
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    class="m-auto max-h-[calc(100dvh-2rem)] w-115 max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-edge bg-white p-5 text-ink backdrop:bg-black/35"
    @close="close"
  >
    <h2 :id="titleId" class="m-0 text-lg font-semibold">Import a page</h2>
    <form v-if="!result" class="mt-3 grid gap-4" @submit.prevent="submit">
      <p class="m-0 text-sm text-muted">Choose a Builder JSON file and select a page to add.</p>
      <label class="grid gap-1 text-sm">
        Builder JSON file
        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          class="w-full rounded-md border border-edge p-2 text-sm file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-control file:px-2 file:py-1"
          autofocus
          @change="readFile"
        />
      </label>
      <label v-if="source" class="grid gap-1 text-sm">
        Page to import
        <select v-model="pageId" class="rounded-md border border-edge p-2">
          <option v-for="page in source.pages" :key="page.id" :value="page.id">
            {{ page.name }} · /{{ page.slug }}
          </option>
        </select>
      </label>
      <p v-if="reading" class="m-0 text-sm text-muted" role="status">Reading project…</p>
      <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="toolbar-button" @click="dialog?.close()">Cancel</button>
        <button
          type="submit"
          class="toolbar-button bg-accent text-white disabled:opacity-50"
          :disabled="!pageId || reading"
        >
          Import page
        </button>
      </div>
    </form>
    <div v-else class="mt-3 grid gap-4">
      <p class="m-0 text-sm" role="status">
        Added <strong>{{ result.page.name }}</strong> at <code>/{{ result.page.slug }}</code
        >.
      </p>
      <section v-if="result.issues.length" class="grid gap-2 rounded-lg border border-edge p-3">
        <h3 class="m-0 text-sm font-semibold">
          {{ result.issues.length }} navigation
          {{ result.issues.length === 1 ? 'issue' : 'issues' }}
        </h3>
        <ul class="m-0 grid max-h-40 gap-2 overflow-y-auto pl-4 text-sm text-muted">
          <li v-for="(issue, index) in result.issues" :key="index">
            <strong>{{ issue.layerName }}</strong> · {{ issue.message }}
          </li>
        </ul>
        <p class="m-0 text-xs text-muted">Find these layers in Export → Project checks.</p>
      </section>
      <div class="flex justify-end">
        <button ref="done" type="button" class="toolbar-button" @click="dialog?.close()">
          Done
        </button>
      </div>
    </div>
  </dialog>
</template>
