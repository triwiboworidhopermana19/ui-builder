<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LibraryItem } from '@ui-builder/project-preset/library'
import type { SharedSection } from '@ui-builder/project-preset'
import type { ReusableComponent } from '@ui-builder/core/reusableComponents'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import ComponentGlyph from './ComponentGlyph.vue'
import ComponentUsage from './ComponentUsage.vue'
import type { PageUsage, ProjectUsage } from './project-usage'

const props = defineProps<{
  sections: SharedSection[]
  linkedSectionIds: ReadonlySet<string>
  components: ReusableComponent[]
  usage: ProjectUsage
}>()

const emit = defineEmits<{
  selectSection: [id: string]
  insert: [item: LibraryItem]
  dragStart: [event: DragEvent, item: LibraryItem]
  dragEnd: []
  editMainComponent: [id: string]
  removeComponent: [id: string]
  openPage: [page: PageUsage]
}>()

const search = ref('')

const query = computed(() => search.value.trim().toLowerCase())
const matchesSearch = (name: string) => name.toLowerCase().includes(query.value)

const pageSections = computed(() =>
  props.sections
    .map((section) => ({
      id: section.id,
      name: section.name || section.props.text || 'Page section',
      linked: props.linkedSectionIds.has(section.id),
    }))
    .filter(({ name }) => matchesSearch(name)),
)

const filteredComponents = computed(() =>
  props.components.filter(({ name }) => matchesSearch(name)),
)

function clearSearch(event: KeyboardEvent) {
  if (event.isComposing) {
    return
  }

  event.preventDefault()
  search.value = ''
}
</script>

<template>
  <section class="editor-panel grid min-w-0 gap-4" aria-label="Reuse">
    <div v-if="sections.length || components.length" class="workspace-search">
      <WorkspaceIcon name="search" />
      <input
        v-model="search"
        type="search"
        aria-label="Search saved sections and components"
        placeholder="Search saved items"
        @keydown.esc="clearSearch"
      />
    </div>

    <section class="grid min-w-0 gap-2" aria-label="Page sections">
      <div>
        <h2
          class="m-0 text-sm font-semibold"
          tabindex="-1"
          data-guide-control="reuse-page-sections"
        >
          Page sections
        </h2>
        <p class="mt-1 mb-0 text-xs text-muted">Edits update every page using the section.</p>
      </div>
      <ul v-if="pageSections.length" class="m-0 grid list-none gap-1.5 p-0">
        <li v-for="entry in pageSections" :key="entry.id" class="grid min-w-0 gap-1">
          <button
            type="button"
            class="toolbar-button flex w-full min-w-0 items-center justify-between gap-2 text-left"
            :aria-label="`${entry.linked ? 'Select' : 'Add'} ${entry.name}`"
            @click="emit('selectSection', entry.id)"
          >
            <span class="truncate" :title="entry.name">{{ entry.name }}</span>
            <span class="shrink-0 text-xs text-muted">{{
              entry.linked ? 'On this page' : 'Add to page'
            }}</span>
          </button>
          <ComponentUsage
            :name="entry.name"
            :pages="usage.sections.get(entry.id) ?? []"
            @open-page="emit('openPage', $event)"
          />
        </li>
      </ul>
      <p v-else class="m-0 text-xs text-muted" role="status">
        {{
          sections.length
            ? 'No matching page sections.'
            : 'Select a top-level container and choose Share across pages in Properties.'
        }}
      </p>
    </section>

    <section class="grid min-w-0 gap-2 border-t border-edge pt-3" aria-label="Components">
      <div>
        <h2 class="m-0 text-sm font-semibold" tabindex="-1" data-guide-control="reuse-components">
          Components
        </h2>
        <p class="mt-1 mb-0 text-xs text-muted">
          Copies can have their own content. Edit the main component to update linked copies.
        </p>
      </div>
      <ul v-if="filteredComponents.length" class="m-0 grid list-none gap-1.5 p-0">
        <li
          v-for="component in filteredComponents"
          :key="component.id"
          class="grid min-w-0 gap-1.5 rounded-lg border border-edge p-2"
        >
          <div class="flex min-w-0 items-center gap-2 text-[0.8125rem] font-medium">
            <ComponentGlyph :type="component.root.type" />
            <span class="truncate" :title="component.name">{{ component.name }}</span>
          </div>
          <ComponentUsage
            :name="component.name"
            :pages="usage.components.get(component.id) ?? []"
            show-copies
            @open-page="emit('openPage', $event)"
          />
          <div class="flex flex-wrap gap-1.5">
            <button
              type="button"
              class="toolbar-button cursor-grab active:cursor-grabbing"
              :aria-label="`Add ${component.name}`"
              :data-guide-control="`reuse-add-${component.name}`"
              draggable="true"
              @click="emit('insert', { kind: 'reusable', key: component.id })"
              @dragstart="emit('dragStart', $event, { kind: 'reusable', key: component.id })"
              @dragend="emit('dragEnd')"
            >
              Add copy
            </button>
            <button
              type="button"
              class="toolbar-button"
              :aria-label="`Edit main component for ${component.name}`"
              :data-guide-control="`reuse-edit-${component.name}`"
              @click="emit('editMainComponent', component.id)"
            >
              Edit main
            </button>
            <button
              type="button"
              class="toolbar-button text-danger"
              :aria-label="`Remove ${component.name} from Reuse`"
              title="Keep existing page copies as independent layers"
              @click="emit('removeComponent', component.id)"
            >
              Remove
            </button>
          </div>
        </li>
      </ul>
      <p v-else class="m-0 text-xs text-muted" role="status">
        {{
          components.length
            ? 'No matching components.'
            : 'Select a layer and choose Save as component in Properties.'
        }}
      </p>
    </section>
  </section>
</template>
