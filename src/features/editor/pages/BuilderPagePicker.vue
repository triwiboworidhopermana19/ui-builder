<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { pageSlug, type BuilderPage, type BuilderProject } from '@ui-builder/project-preset'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import BuilderPageImportDialog from './BuilderPageImportDialog.vue'
import type { ImportedPage } from './useEditorPages'

const props = defineProps<{
  pages: BuilderPage[]
  current: BuilderPage
  home: string
  save: (
    name: string,
    slug: string,
    mode: 'add' | 'edit' | 'duplicate',
    home: boolean,
  ) => string | undefined
  importPage: (source: BuilderProject, pageId: string) => ImportedPage | string
}>()

const emit = defineEmits<{ select: [id: string] }>()
const dialog = useTemplateRef('dialog')
const nameField = useTemplateRef('nameField')
const options = useTemplateRef('options')
const optionsButton = useTemplateRef('optionsButton')
const importDialog = useTemplateRef('importDialog')

const mode = ref<'add' | 'edit' | 'duplicate'>('add')
const name = ref('')
const slug = ref('')
const customSlug = ref(false)
const makeHome = ref(false)
const error = ref('')

const dialogTitles = {
  add: 'Add page',
  edit: 'Page settings',
  duplicate: 'Duplicate page',
}

function open(next: typeof mode.value) {
  if (options.value) {
    options.value.open = false
  }

  mode.value = next

  if (next === 'edit') {
    name.value = props.current.name
  } else if (next === 'duplicate') {
    name.value = `${props.current.name} copy`
  } else {
    name.value = ''
  }

  slug.value = next === 'edit' ? props.current.slug : pageSlug(name.value)
  customSlug.value = next === 'edit'
  makeHome.value = next === 'edit' && props.current.id === props.home
  error.value = ''

  dialog.value?.showModal()
  void nextTick(() => nameField.value?.focus())
}

function closeOptions() {
  if (options.value) {
    options.value.open = false
  }

  optionsButton.value?.focus()
}

function submit() {
  error.value = props.save(name.value, slug.value, mode.value, makeHome.value) ?? ''

  if (!error.value) {
    dialog.value?.close()
  }
}

function openImport() {
  closeOptions()
  importDialog.value?.open()
}
</script>

<template>
  <section
    class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 border-b border-edge p-3"
    aria-label="Pages"
  >
    <label class="grid min-w-0 gap-1 text-xs font-semibold">
      Page
      <span class="relative grid min-w-0">
        <select
          class="min-w-0 appearance-none rounded-md border border-edge bg-white py-2 ps-2 pe-8 text-sm forced-colors:appearance-auto"
          data-guide-control="page-select"
          :value="current.id"
          @change="emit('select', ($event.currentTarget as HTMLSelectElement).value)"
        >
          <option v-for="page in pages" :key="page.id" :value="page.id">
            {{ page.name }}
          </option>
        </select>
        <WorkspaceIcon
          name="chevron"
          class="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 rotate-90 text-muted forced-colors:hidden"
        />
      </span>
    </label>
    <details ref="options" name="sidebar-options" class="relative" @keydown.esc.stop="closeOptions">
      <summary
        ref="optionsButton"
        class="toolbar-button workspace-options-toggle"
        aria-label="Page options"
        title="Page options"
      >
        <span aria-hidden="true">···</span>
      </summary>
      <div class="workspace-options-list">
        <button
          type="button"
          class="toolbar-button"
          data-guide-control="add-page"
          @click="open('add')"
        >
          Add page
        </button>
        <button type="button" class="toolbar-button" @click="open('edit')">Page settings</button>
        <button type="button" class="toolbar-button" @click="open('duplicate')">
          Duplicate page
        </button>
        <button type="button" class="toolbar-button" @click="openImport">Import a page</button>
      </div>
    </details>
    <dialog
      ref="dialog"
      aria-labelledby="builder-page-dialog"
      class="m-auto w-100 max-w-[calc(100%-2rem)] rounded-xl border border-edge bg-white p-5 text-ink backdrop:bg-black/35"
      @close="optionsButton?.focus()"
    >
      <form class="grid gap-4" @submit.prevent="submit">
        <h2 id="builder-page-dialog" class="m-0 text-lg font-semibold">
          {{ dialogTitles[mode] }}
        </h2>
        <label class="grid gap-1 text-sm">
          Name
          <input
            ref="nameField"
            v-model="name"
            maxlength="80"
            required
            class="rounded-md border border-edge p-2"
            @input="
              !customSlug && (slug = pageSlug(($event.currentTarget as HTMLInputElement).value))
            "
          />
        </label>
        <label class="grid gap-1 text-sm">
          URL slug
          <input
            v-model="slug"
            maxlength="80"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            class="rounded-md border border-edge p-2"
            @input="customSlug = true"
          />
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input
            v-model="makeHome"
            type="checkbox"
            :disabled="mode === 'edit' && current.id === home"
          />
          Home page
        </label>
        <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="toolbar-button" @click="dialog?.close()">Cancel</button>
          <button type="submit" class="toolbar-button">Save page</button>
        </div>
      </form>
    </dialog>
    <BuilderPageImportDialog
      ref="importDialog"
      :import-page="importPage"
      @imported="emit('select', $event)"
      @closed="optionsButton?.focus()"
    />
  </section>
</template>
