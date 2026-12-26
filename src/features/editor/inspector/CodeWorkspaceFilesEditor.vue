<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import {
  codeLanguages,
  maxWorkspaceFiles,
  normalizeFilePath,
  readWorkspaceFiles,
  validateWorkspaceFiles,
  type WorkspaceFile,
} from '@ui-builder/code-ui'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import RecordEditorDialog from '../records/RecordEditorDialog.vue'

const props = defineProps<{ source: string; initialPath?: string }>()
const emit = defineEmits<{ save: [changes: { text: string; initialPath: string }] }>()

const savedFiles = computed(() => readWorkspaceFiles(props.source))
const draft = ref<WorkspaceFile[]>([])
const selectedIndex = ref(0)
const initialIndex = ref(-1)
const error = ref('')
const selectedFile = computed(() => draft.value[selectedIndex.value])
const dialog = useTemplateRef('dialog')
const pathInput = useTemplateRef('pathInput')
const fieldClass =
  'w-full min-w-0 rounded-md border border-field-edge bg-white px-2.5 py-2 text-base font-normal text-ink'

async function open() {
  draft.value = savedFiles.value?.map((file) => ({ ...file })) ?? []
  const initialPath = normalizeFilePath(props.initialPath ?? '')
  initialIndex.value = draft.value.findIndex(({ path }) => path === initialPath)
  selectedIndex.value = Math.max(initialIndex.value, 0)
  error.value = ''
  await nextTick()
  dialog.value?.open()
}

async function addFile() {
  draft.value.push({ path: '', text: '' })
  selectedIndex.value = draft.value.length - 1
  error.value = ''
  await nextTick()
  pathInput.value?.focus()
}

function removeFile() {
  const index = selectedIndex.value
  draft.value.splice(index, 1)
  selectedIndex.value = Math.min(index, draft.value.length - 1)
  if (initialIndex.value === index) {
    initialIndex.value = -1
  } else if (initialIndex.value > index) {
    initialIndex.value--
  }
  error.value = ''
}

function fileLabel(file: WorkspaceFile, index: number) {
  return file.path.trim() || `Untitled file ${index + 1}`
}

function save() {
  const { files, error: validationError } = validateWorkspaceFiles(draft.value)
  if (!files) {
    error.value = validationError
    return
  }

  const initialPath = files[initialIndex.value]?.path ?? ''
  const previousFiles = savedFiles.value ?? []
  const previousPath = normalizeFilePath(props.initialPath ?? '')
  const previousInitial = previousFiles.find(({ path }) => path === previousPath)?.path ?? ''
  const text = JSON.stringify(files)

  if (text !== JSON.stringify(previousFiles) || initialPath !== previousInitial) {
    emit('save', { text, initialPath })
  }

  dialog.value?.close()
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <span class="text-xs text-muted">
      <template v-if="savedFiles"
        >{{ savedFiles.length }} {{ savedFiles.length === 1 ? 'file' : 'files' }}</template
      >
      <template v-else>Files could not be read</template>
    </span>
    <button type="button" class="toolbar-button text-sm font-semibold" @click="open">
      Edit files
    </button>
  </div>

  <RecordEditorDialog
    ref="dialog"
    title="Edit files"
    save-label="Save files"
    @input="error = ''"
    @save="save"
    @keydown.stop
  >
    <template #actions>
      <button
        type="button"
        class="toolbar-button"
        :disabled="draft.length >= maxWorkspaceFiles"
        @click="addFile"
      >
        <WorkspaceIcon name="plus" /> Add file
      </button>
    </template>

    <template v-if="selectedFile">
      <div class="flex flex-wrap items-end gap-2">
        <label class="style-field flex-[1_1_12rem]">
          File to edit
          <select v-model="selectedIndex" :class="fieldClass">
            <option v-for="(file, index) in draft" :key="index" :value="index">
              {{ fileLabel(file, index) }}
            </option>
          </select>
        </label>
        <button type="button" class="toolbar-button" @click="removeFile">Remove file</button>
      </div>
      <label class="style-field">
        File path
        <input
          ref="pathInput"
          v-model="selectedFile.path"
          :class="fieldClass"
          type="text"
          placeholder="src/main.ts"
          spellcheck="false"
          autocapitalize="off"
        />
      </label>
      <label class="style-field">
        Code
        <textarea
          v-model="selectedFile.text"
          :class="fieldClass"
          class="resize-y font-mono"
          rows="8"
          spellcheck="false"
          autocapitalize="off"
          wrap="off"
        ></textarea>
      </label>
      <label class="style-field">
        Language
        <select v-model="selectedFile.language" :class="fieldClass">
          <option :value="undefined">Detect from file name</option>
          <option
            v-if="
              selectedFile.language !== undefined &&
              !codeLanguages.some(({ value }) => value === selectedFile?.language)
            "
            :value="selectedFile.language"
          >
            Plain text (saved setting)
          </option>
          <option v-for="{ value, label } in codeLanguages" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>
      <label class="style-field">
        File to open first
        <select v-model="initialIndex" :class="fieldClass">
          <option :value="-1">First file in the list</option>
          <option v-for="(file, index) in draft" :key="index" :value="index">
            {{ fileLabel(file, index) }}
          </option>
        </select>
      </label>
    </template>
    <p v-else class="m-0 text-sm text-muted">Add a file to show it in the workspace.</p>
    <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
  </RecordEditorDialog>
</template>
