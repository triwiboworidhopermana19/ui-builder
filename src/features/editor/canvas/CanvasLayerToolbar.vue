<script setup lang="ts">
import { computed, nextTick } from 'vue'
import type { DropTarget, LayoutNode } from '@ui-builder/core/layout'
import { componentRegistry } from '../component-registry'

const props = defineProps<{
  node: LayoutNode
  index: number
  nodeCount: number
  selectedId?: string
  parentId?: string
  structureLocked?: boolean
  fixedRoot?: boolean
}>()

const emit = defineEmits<{
  select: [id: string]
  move: [id: string, target: DropTarget]
}>()

const locationSuffix = computed(() => (props.parentId === undefined ? '' : ' in container'))

async function moveWithButton(event: MouseEvent, id: string, index: number) {
  const button = event.currentTarget as HTMLButtonElement

  if (button.getAttribute('aria-disabled') === 'true') {
    return
  }

  emit('move', id, { index, parentId: props.parentId })
  await nextTick()
  button.focus({ preventScroll: true })
}
</script>

<template>
  <div
    class="canvas-node-toolbar absolute top-0 right-0 z-2 flex max-w-full rounded-md border border-edge bg-control shadow-sm"
    :class="{ 'canvas-node-toolbar-selected': node.id === selectedId }"
    @click.stop
  >
    <span
      v-if="!structureLocked && !fixedRoot"
      class="drag-handle grid cursor-grab place-items-center px-2 text-muted select-none active:cursor-grabbing"
      draggable="true"
      aria-hidden="true"
      title="Drag to reorder"
      :data-drag-node="node.id"
      >⠿</span
    >
    <button
      class="select-action min-w-0 flex-1 cursor-pointer truncate border-0 bg-transparent px-3 py-[0.35rem] text-left text-[0.8rem] font-semibold hover:bg-control-hover"
      type="button"
      :aria-label="`Select ${componentRegistry[node.type].label} at position ${index + 1}${locationSuffix}`"
      :aria-pressed="node.id === selectedId"
      @click="emit('select', node.id)"
    >
      {{ componentRegistry[node.type].label }}
    </button>
    <template v-if="!structureLocked && nodeCount > 1">
      <button
        class="move-action min-h-8 min-w-8 cursor-pointer border-0 bg-transparent hover:bg-control-hover aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
        type="button"
        :aria-label="`Move ${componentRegistry[node.type].label} at position ${index + 1}${locationSuffix} up`"
        :aria-disabled="index === 0"
        @click="moveWithButton($event, node.id, index - 1)"
      >
        ↑
      </button>
      <button
        class="move-action min-h-8 min-w-8 cursor-pointer border-0 bg-transparent hover:bg-control-hover aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
        type="button"
        :aria-label="`Move ${componentRegistry[node.type].label} at position ${index + 1}${locationSuffix} down`"
        :aria-disabled="index === nodeCount - 1"
        @click="moveWithButton($event, node.id, index + 2)"
      >
        ↓
      </button>
    </template>
  </div>
</template>
