<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { componentCategories } from '@ui-builder/project-preset/componentDefinitions'
import { componentRegistry, type ComponentKey } from '../component-registry'
import {
  blockTemplates,
  type LibraryItem,
  type LibraryView,
} from '@ui-builder/project-preset/library'
import type { LibraryGuideItem } from '../editor-guide'
import BuilderDockSwitcher from '../BuilderDockSwitcher.vue'
import ComponentGlyph from './ComponentGlyph.vue'
import LibraryBlockThumbnail from './LibraryBlockThumbnail.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ highlightedItem?: LibraryGuideItem }>()

const emit = defineEmits<{
  insert: [item: LibraryItem]
  dragStart: [event: DragEvent, item: LibraryItem]
  dragEnd: []
}>()

const view = defineModel<LibraryView>('view', { default: 'components' })

const libraryPanels: { id: LibraryView; label: string }[] = [
  { id: 'components', label: 'Elements' },
  { id: 'blocks', label: 'Blocks' },
]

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

const blockKeys = Object.keys(blockTemplates) as (keyof typeof blockTemplates)[]

const groups = computed(() => {
  const matchingComponents = componentKeys.filter((key) => {
    const { category, label } = componentRegistry[key]

    return matchesSearch(label, category)
  })

  const categories = new Set([
    ...componentCategories,
    ...matchingComponents.map((key) => componentRegistry[key].category),
  ])

  return [...categories].flatMap((category) => {
    const keys = matchingComponents.filter((key) => componentRegistry[key].category === category)

    return keys.length ? [{ category, keys }] : []
  })
})

const blocks = computed(() =>
  blockKeys.filter((key) => {
    const { label, description } = blockTemplates[key]

    return matchesSearch(label, description)
  }),
)

function isHighlighted(kind: LibraryGuideItem['kind'], key: LibraryGuideItem['key']) {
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
            v-for="key in group.keys"
            :key="key"
            class="palette-action flex min-h-8 min-w-0 cursor-grab items-center gap-2 rounded-md border-0 bg-transparent px-1.5 py-1 text-left text-[0.8125rem] hover:bg-control-hover active:cursor-grabbing"
            type="button"
            :aria-label="`Add ${componentRegistry[key].label}`"
            :data-library-highlight="isHighlighted('component', key) || undefined"
            draggable="true"
            @click="emit('insert', { kind: 'component', key })"
            @dragstart="emit('dragStart', $event, { kind: 'component', key })"
            @dragend="emit('dragEnd')"
          >
            <ComponentGlyph :type="key" />
            <span class="min-w-0 flex-1 truncate">{{ componentRegistry[key].label }}</span>
            <WorkspaceIcon name="plus" class="text-muted" />
          </button>
        </div>
      </div>
      <p v-if="!groups.length" class="mt-3 mb-0 text-sm text-muted" role="status">
        No matching components.
      </p>
    </template>
    <template v-else>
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
</style>
