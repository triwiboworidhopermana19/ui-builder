<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { filterLayers, layerIsExpanded, normalizeLayerSearch } from './layer-labels'
import {
  findLayoutNode,
  reusableInstanceRoot,
  type DropTarget,
  type LayoutNode,
} from '@ui-builder/core/layout'
import { componentRegistry } from '../component-registry'
import { useLayersDragDrop } from './useLayersDragDrop'
import BuilderLayerList from './BuilderLayerList.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  nodes: LayoutNode[]
  selectedId?: string
  sharedSectionIds: ReadonlySet<string>
  fixedRoot?: boolean
}>()

const expansion = defineModel<Map<string, boolean>>('expansion', { required: true })
const searchQuery = defineModel<string>('searchQuery', { default: '' })

const emit = defineEmits<{
  select: [id: string]
  move: [id: string, target: DropTarget]
  rename: [name: string]
  duplicate: []
}>()

const selectedLocation = computed(() =>
  props.selectedId === undefined ? undefined : findLayoutNode(props.nodes, props.selectedId),
)

const structureLocked = computed(() =>
  Boolean(
    reusableInstanceRoot(props.nodes, selectedLocation.value?.parentId) ||
    (props.fixedRoot && selectedLocation.value?.parentId === undefined),
  ),
)

const canMoveUp = computed(() => !structureLocked.value && (selectedLocation.value?.index ?? 0) > 0)

const canMoveDown = computed(() => {
  const location = selectedLocation.value

  return (
    !structureLocked.value &&
    location !== undefined &&
    location.index < location.siblings.length - 1
  )
})

const panel = useTemplateRef('panel')
const actions = useTemplateRef('actions')
const actionsButton = useTemplateRef('actionsButton')
const nameInput = useTemplateRef('nameInput')
const renaming = ref(false)
const nameDraft = ref('')

const searchTerm = computed(() => normalizeLayerSearch(searchQuery.value))
const visibleNodes = computed(() => filterLayers(props.nodes, searchTerm.value))

const defaultName = computed(() => {
  const node = selectedLocation.value?.node

  return node ? componentRegistry[node.type].label : ''
})

async function startRename() {
  const node = selectedLocation.value?.node

  if (!node || renaming.value) {
    return
  }

  nameDraft.value = node.name ?? ''
  closeActions()
  renaming.value = true
  await nextTick()
  nameInput.value?.focus()
  nameInput.value?.select()
}

function finishRename() {
  renaming.value = false
  focusActionsButton()
}

function closeActions() {
  if (actions.value) {
    actions.value.open = false
  }
}

function focusActionsButton() {
  closeActions()
  actionsButton.value?.focus()
}

function saveName() {
  emit('rename', nameDraft.value)
  finishRename()
}

function clearSearch(event: KeyboardEvent) {
  if (event.isComposing) {
    return
  }

  event.preventDefault()
  searchQuery.value = ''
}

function toggleContainer(id: string) {
  const node = findLayoutNode(props.nodes, id)?.node

  if (!node) {
    return
  }

  const next = new Map(expansion.value)
  next.set(id, !layerIsExpanded(node, expansion.value, props.sharedSectionIds.has(id)))
  expansion.value = next
}

function moveSelected(direction: 'up' | 'down') {
  const location = selectedLocation.value

  if (!location || !(direction === 'up' ? canMoveUp.value : canMoveDown.value)) {
    return
  }

  emit('move', location.node.id, {
    parentId: location.parentId,
    index: location.index + (direction === 'up' ? -1 : 2),
  })
  focusActionsButton()
}

function duplicateLayer() {
  if (structureLocked.value) {
    return
  }

  closeActions()

  emit('duplicate')
}

const { draggedId, dropMarker, startDrag, showDrop, leaveLayers, finishDrag, dropLayer } =
  useLayersDragDrop(props, (id, { marker, target }) => {
    emit('move', id, target)
    if (marker.placement === 'inside') {
      expansion.value = new Map(expansion.value).set(marker.rowId, true)
    }
  })

watch([() => props.selectedId, () => selectedLocation.value?.node.name], () => {
  renaming.value = false
})

watch(
  () => props.selectedId,
  async (id) => {
    closeActions()

    if (!id) {
      return
    }

    const next = new Map(expansion.value)
    let parent = selectedLocation.value?.parentId

    while (parent) {
      next.set(parent, true)
      parent = findLayoutNode(props.nodes, parent)?.parentId
    }

    expansion.value = next
    await nextTick()
    panel.value
      ?.querySelector(`[data-layer-row="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  },
  { immediate: true, flush: 'post' },
)
</script>

<template>
  <section
    ref="panel"
    class="editor-panel min-w-0"
    aria-labelledby="layers"
    @dragstart="startDrag"
    @dragover="showDrop"
    @dragleave="leaveLayers"
    @dragend="finishDrag"
    @drop="dropLayer"
  >
    <div class="flex items-center gap-2">
      <h2 id="layers" class="sr-only">Layers</h2>
      <div class="workspace-search min-w-0 flex-1">
        <WorkspaceIcon name="search" />
        <input
          v-model="searchQuery"
          type="search"
          aria-label="Search layers"
          placeholder="Search layers"
          @keydown.esc="clearSearch"
        />
      </div>
      <details
        v-if="selectedLocation"
        ref="actions"
        name="sidebar-options"
        class="relative shrink-0"
        @keydown.esc.stop="focusActionsButton"
      >
        <summary
          ref="actionsButton"
          class="toolbar-button workspace-options-toggle"
          aria-label="Layer actions"
          title="Layer actions"
        >
          <span aria-hidden="true">···</span>
        </summary>
        <div class="workspace-options-list">
          <button class="toolbar-button text-left" type="button" @click="startRename">
            Rename
          </button>
          <button
            class="toolbar-button text-left"
            type="button"
            :aria-disabled="!canMoveUp"
            @click="moveSelected('up')"
          >
            Move up
          </button>
          <button
            class="toolbar-button text-left"
            type="button"
            :aria-disabled="!canMoveDown"
            @click="moveSelected('down')"
          >
            Move down
          </button>
          <button
            type="button"
            class="toolbar-button"
            :disabled="structureLocked"
            @click="duplicateLayer"
          >
            Duplicate layer
          </button>
        </div>
      </details>
    </div>
    <form
      v-if="renaming"
      class="mt-3 grid gap-2"
      @submit.prevent="saveName"
      @keydown.esc.stop.prevent="finishRename"
    >
      <label class="grid gap-1 text-sm font-semibold">
        Layer name
        <input
          ref="nameInput"
          v-model="nameDraft"
          class="w-full min-w-0 rounded-md border border-field-edge px-2 py-1.5 font-normal"
          type="text"
          :placeholder="defaultName"
        />
      </label>
      <div class="flex flex-wrap gap-1">
        <button class="toolbar-button px-2 py-1 text-sm" type="submit">Save</button>
        <button class="toolbar-button px-2 py-1 text-sm" type="button" @click="finishRename">
          Cancel
        </button>
      </div>
    </form>
    <div v-if="visibleNodes.length" class="-mx-1 mt-2 overflow-x-auto p-1">
      <BuilderLayerList
        :nodes="visibleNodes"
        :shared-section-ids="sharedSectionIds"
        :fixed-root="fixedRoot"
        :expansion="expansion"
        :search-term="searchTerm"
        :selected-id="selectedId"
        :dragged-id="draggedId"
        :drop-marker="dropMarker"
        @select="emit('select', $event)"
        @toggle="toggleContainer"
      />
    </div>
    <p v-else-if="searchTerm" class="mt-3 mb-0 text-sm text-muted" role="status">
      No matching layers.
    </p>
    <p v-else class="mt-3 mb-0 text-sm text-muted">No layers yet.</p>
  </section>
</template>
