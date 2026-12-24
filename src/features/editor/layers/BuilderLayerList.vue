<script setup lang="ts">
import type { LayerDropMarker } from '@ui-builder/core/layerDrop'
import { layerIsExpanded, layerLabelLines, layerTitle } from './layer-labels'
import type { LayoutNode } from '@ui-builder/core/layout'
import ComponentGlyph from '../library/ComponentGlyph.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  nodes: LayoutNode[]
  expansion: ReadonlyMap<string, boolean>
  selectedId?: string
  nested?: boolean
  structureLocked?: boolean
  fixedRoot?: boolean
  searchTerm: string
  draggedId?: string
  dropMarker?: LayerDropMarker
  sharedSectionIds?: ReadonlySet<string>
}>()

const emit = defineEmits<{ select: [id: string]; toggle: [id: string] }>()

function isExpanded(node: LayoutNode) {
  return layerIsExpanded(node, props.expansion, props.sharedSectionIds?.has(node.id))
}
</script>

<template>
  <ol
    class="m-0 grid list-none gap-0.5 p-0"
    :class="{ 'ms-2.5 border-s border-edge ps-1.5': nested }"
    role="list"
  >
    <li v-for="node in nodes" :key="node.id" class="min-w-0" :data-layer-id="node.id">
      <div
        class="group/layer relative flex min-w-24 rounded-md border hover:bg-control"
        :class="{
          'border-edge bg-control-hover': node.id === selectedId,
          'border-transparent': node.id !== selectedId,
          'opacity-55': node.id === draggedId,
          'ring-2 ring-accent ring-inset':
            dropMarker?.rowId === node.id && dropMarker.placement === 'inside',
        }"
        :data-layer-row="node.id"
      >
        <span
          v-if="dropMarker?.rowId === node.id && dropMarker.placement !== 'inside'"
          class="pointer-events-none absolute inset-x-0 z-1 h-0.5 rounded-full bg-accent"
          :class="dropMarker.placement === 'before' ? '-top-0.5' : '-bottom-0.5'"
          aria-hidden="true"
        />
        <button
          v-if="!searchTerm && node.type === 'container' && node.children.length"
          class="grid w-6 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-muted hover:bg-control-hover"
          type="button"
          :aria-expanded="isExpanded(node)"
          :aria-label="`${isExpanded(node) ? 'Collapse' : 'Expand'} ${layerTitle(node)}`"
          @click="emit('toggle', node.id)"
        >
          <WorkspaceIcon name="chevron" class="size-3" :class="{ 'rotate-90': isExpanded(node) }" />
        </button>
        <span v-else class="w-6 shrink-0" aria-hidden="true" />
        <button
          class="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent px-0.5 py-1 text-left text-[0.8125rem]"
          type="button"
          :aria-pressed="node.id === selectedId"
          :title="layerTitle(node)"
          @click="emit('select', node.id)"
        >
          <ComponentGlyph :type="node.type" class="layer-glyph" />
          <span class="grid min-w-0 flex-1">
            <span
              v-for="(line, lineIndex) in layerLabelLines(node, searchTerm)"
              :key="lineIndex"
              :class="[
                lineIndex === 0 ? 'font-medium' : 'text-xs text-muted',
                'truncate',
                { 'sr-only': lineIndex > 0 && !line.some((part) => part.match) },
              ]"
            >
              <template v-for="(part, index) in line" :key="index">
                <mark v-if="part.match" class="rounded-xs bg-amber-200 text-ink">{{
                  part.text
                }}</mark>
                <template v-else>{{ part.text }}</template>
              </template>
            </span>
          </span>
          <span
            v-if="node.reusableComponentId || sharedSectionIds?.has(node.id)"
            class="shrink-0 text-accent"
            :title="node.reusableComponentId ? 'Component copy' : 'Page section'"
          >
            <WorkspaceIcon
              :name="node.reusableComponentId ? 'library' : 'duplicate'"
              class="size-3.5"
            />
            <span class="sr-only">{{
              node.reusableComponentId ? 'Component copy' : 'Page section'
            }}</span>
          </span>
        </button>
        <span
          v-if="!structureLocked && !fixedRoot"
          class="grid cursor-grab place-items-center px-1.5 text-muted opacity-0 select-none group-focus-within/layer:opacity-100 group-hover/layer:opacity-100 active:cursor-grabbing pointer-coarse:opacity-100"
          draggable="true"
          aria-hidden="true"
          title="Drag to move layer"
          :data-layer-grip="node.id"
          >⠿</span
        >
      </div>
      <BuilderLayerList
        v-if="node.type === 'container' && node.children.length && (searchTerm || isExpanded(node))"
        :nodes="node.children"
        :expansion="expansion"
        :search-term="searchTerm"
        :selected-id="selectedId"
        :dragged-id="draggedId"
        :drop-marker="dropMarker"
        :structure-locked="structureLocked || Boolean(node.reusableComponentId)"
        nested
        @select="emit('select', $event)"
        @toggle="emit('toggle', $event)"
      />
    </li>
  </ol>
</template>
