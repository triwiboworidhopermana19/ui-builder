<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { componentCategories } from '@ui-builder/project-preset/componentDefinitions'
import { componentRegistry, type ComponentKey } from '../component-registry'
import {
  blockTemplates,
  layoutElements,
  type LibraryItem,
} from '@ui-builder/project-preset/library'
import type { LibraryGuideItem } from '../editor-guide'
import BuilderDockSwitcher from '../BuilderDockSwitcher.vue'
import ComponentGlyph from './ComponentGlyph.vue'
import LibraryBlockThumbnail from './LibraryBlockThumbnail.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import {
  projectTemplates,
  type EditorLibraryView,
  type ProjectTemplateId,
} from '../templates/project-templates'

const props = defineProps<{
  highlightedItem?: LibraryGuideItem
  parentLabel?: string
  mainComponent?: boolean
}>()

const emit = defineEmits<{
  insert: [item: LibraryItem]
  clearTarget: []
  dragStart: [event: DragEvent, item: LibraryItem]
  dragEnd: []
  useTemplate: [id: ProjectTemplateId]
}>()

const view = defineModel<EditorLibraryView>('view', { default: 'components' })

const panels: { id: EditorLibraryView; label: string }[] = [
  { id: 'components', label: 'Elements' },
  { id: 'blocks', label: 'Blocks' },
  { id: 'templates', label: 'Template' },
]
const libraryPanels = computed(() =>
  props.mainComponent ? panels.filter(({ id }) => id !== 'templates') : panels,
)

const search = defineModel<string>('search', { default: '' })
const panel = useTemplateRef('panel')
const query = computed(() => search.value.trim().toLowerCase())
const matchesSearch = (...terms: string[]) => terms.join(' ').toLowerCase().includes(query.value)

const excludedComponentKeys = new Set([
  'dashboard',
  'dashboardHeader',
  'dashboardSidebar',
  'dashboardSummary',
  'metric',
  'product',
  'storefront',
])

const componentKeys = (Object.keys(componentRegistry) as ComponentKey[]).filter(
  (key) => !excludedComponentKeys.has(key),
)
const palette = [
  ...componentKeys.map((key) => ({
    item: { kind: 'component', key } as const,
    label: componentRegistry[key].label,
    category: key === 'container' ? 'Layout' : componentRegistry[key].category,
    glyph: key,
  })),
  ...layoutElements.map(({ key, label }) => ({
    item: { kind: 'layout', key } as const,
    label,
    category: 'Layout',
    glyph: 'container' as const,
  })),
]

type BlockKey = keyof typeof blockTemplates
const starterSections = new Set<BlockKey>([
  'hero',
  'features',
  'spotlight',
  'faq',
  'announcement',
  'testimonialGrid',
  'results',
  'gettingStarted',
])
const blockKeys = [
  ...starterSections,
  ...(Object.keys(blockTemplates) as BlockKey[]).filter((key) => !starterSections.has(key)),
]

const groups = computed(() => {
  const matches = palette.filter(({ label, category }) => matchesSearch(label, category))
  const categories = new Set([
    'Layout',
    ...componentCategories,
    ...matches.map(({ category }) => category),
  ])

  return [...categories].flatMap((category) => {
    const elements = matches.filter((element) => element.category === category)

    return elements.length ? [{ category, elements }] : []
  })
})

const blocks = computed(() =>
  blockKeys.filter((key) => {
    const { label, description } = blockTemplates[key]

    return matchesSearch(label, description)
  }),
)
const templates = computed(() =>
  projectTemplates.filter(({ label, description }) => matchesSearch(label, description)),
)

function isHighlighted(kind: LibraryItem['kind'], key: LibraryItem['key']) {
  return props.highlightedItem?.kind === kind && props.highlightedItem.key === key
}

function focusLibraryItem() {
  if (!props.highlightedItem) {
    return
  }

  const target = panel.value?.querySelector<HTMLButtonElement>('[data-library-highlight]')
  target?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  target?.focus({ preventScroll: true })
}

onMounted(focusLibraryItem)
watch(
  () => props.highlightedItem,
  () => void nextTick(focusLibraryItem),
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
  <section ref="panel" class="editor-panel min-w-0" aria-labelledby="library">
    <h2 id="library" class="sr-only">Library</h2>
    <div
      v-if="parentLabel && view !== 'templates'"
      class="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs"
      role="group"
      aria-label="Insertion target"
    >
      <span class="min-w-0 truncate font-semibold" :title="parentLabel"
        >Inside {{ parentLabel }}</span
      >
      <button type="button" class="toolbar-button" @click="emit('clearTarget')">Add to page</button>
    </div>
    <BuilderDockSwitcher
      v-model="view"
      :panels="libraryPanels"
      class="library-views"
      label="Library view"
      scroll-label="Library"
    />
    <div class="workspace-search mt-3">
      <WorkspaceIcon name="search" />
      <input
        v-model="search"
        type="search"
        aria-label="Search library"
        placeholder="Search library"
        @keydown.esc="clearSearch"
      />
    </div>
    <template v-if="view === 'components'">
      <div v-for="group in groups" :key="group.category" class="mt-4">
        <h3
          class="mt-0 mb-1 px-2 text-[0.6875rem] font-semibold tracking-wide text-muted uppercase"
        >
          {{ group.category }}
        </h3>
        <div class="palette grid gap-0.5">
          <button
            v-for="{ item, label, glyph } in group.elements"
            :key="`${item.kind}:${item.key}`"
            class="palette-action flex min-h-8 min-w-0 cursor-grab items-center gap-2 rounded-md border-0 bg-transparent px-1.5 py-1 text-left text-[0.8125rem] hover:bg-control-hover active:cursor-grabbing"
            type="button"
            :aria-label="`Add ${label}`"
            :data-library-highlight="isHighlighted(item.kind, item.key) || undefined"
            draggable="true"
            @click="emit('insert', item)"
            @dragstart="emit('dragStart', $event, item)"
            @dragend="emit('dragEnd')"
          >
            <ComponentGlyph :type="glyph" />
            <span class="min-w-0 flex-1 truncate">{{ label }}</span>
            <WorkspaceIcon name="plus" class="text-muted" />
          </button>
        </div>
      </div>
      <p v-if="!groups.length" class="mt-3 mb-0 text-sm text-muted" role="status">
        No matching components.
      </p>
    </template>
    <template v-else-if="view === 'blocks'">
      <div v-if="blocks.length" class="mt-3 grid min-w-0 gap-2.5">
        <button
          v-for="key in blocks"
          :key="key"
          class="workspace-block-card min-w-0 cursor-grab text-left active:cursor-grabbing"
          type="button"
          :aria-label="`Add ${blockTemplates[key].label}`"
          :data-library-highlight="isHighlighted('block', key) || undefined"
          :aria-description="blockTemplates[key].description"
          draggable="true"
          @click="emit('insert', { kind: 'block', key })"
          @dragstart="emit('dragStart', $event, { kind: 'block', key })"
          @dragend="emit('dragEnd')"
        >
          <span class="workspace-block-preview" aria-hidden="true">
            <LibraryBlockThumbnail :node="blockTemplates[key].root" />
          </span>
          <span class="workspace-block-caption">
            <span
              class="flex min-w-0 items-start justify-between gap-2 text-[0.8125rem] leading-tight font-semibold"
            >
              <span>{{ blockTemplates[key].label }}</span>
              <span class="workspace-block-add" aria-hidden="true"
                ><WorkspaceIcon name="plus"
              /></span>
            </span>
            <span class="text-xs leading-snug text-muted">{{
              blockTemplates[key].description
            }}</span>
          </span>
        </button>
      </div>
      <p v-else class="mt-3 mb-0 text-sm text-muted" role="status">No matching blocks.</p>
    </template>
    <template v-else-if="view === 'templates' && !mainComponent">
      <div v-if="templates.length" class="mt-3 grid min-w-0 gap-2.5">
        <button
          v-for="template in templates"
          :key="template.id"
          class="workspace-block-card workspace-template-card min-w-0 cursor-pointer text-left"
          type="button"
          :data-template="template.id"
          :aria-label="`Use ${template.label} template`"
          :aria-description="template.description"
          @click="emit('useTemplate', template.id)"
        >
          <span class="workspace-block-preview" aria-hidden="true">
            <LibraryBlockThumbnail :node="blockTemplates[template.thumbnail].root" />
          </span>
          <span class="workspace-block-caption">
            <span
              class="flex items-center justify-between gap-2 text-sm leading-tight font-semibold"
            >
              {{ template.label }}
              <WorkspaceIcon name="chevron" class="workspace-template-arrow" aria-hidden="true" />
            </span>
            <span class="text-xs leading-snug text-muted">{{ template.description }}</span>
          </span>
        </button>
      </div>
      <p v-else class="mt-3 mb-0 text-sm text-muted" role="status">No matching templates.</p>
    </template>
  </section>
</template>

<style scoped>
[data-library-highlight] {
  background: var(--color-control-hover);
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.library-views {
  position: static;
  overflow: hidden;
  border: 1px solid var(--color-edge);
  border-radius: 0.625rem;
}

.library-views :deep(.dock-tabs-track) {
  width: 100%;
}

.library-views :deep(.dock-tabs-track .workspace-button) {
  min-width: 0;
  flex: 1;
  padding-inline: 0.25rem;
  overflow-wrap: anywhere;
  white-space: normal;
}
</style>
