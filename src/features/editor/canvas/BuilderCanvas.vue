<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { DropTarget, LayoutNode } from '@ui-builder/core/layout'
import type { LibraryItem } from '@ui-builder/project-preset/library'
import type { BuilderProject } from '@ui-builder/project-preset'
import { useCanvasDragDrop } from './useCanvasDragDrop'
import { useCanvasViewport } from './useCanvasViewport'
import { websiteCanvasDropTarget } from './website-canvas-interactions'
import BuilderCanvasList from './BuilderCanvasList.vue'
import BuilderViewport from './BuilderViewport.vue'
import WebsitePreview from '../preview/WebsitePreview.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  nodes: LayoutNode[]
  width: number
  height: number
  styles?: string
  selectedId?: string
  canvasMessage: string
  draggedLibraryItem?: LibraryItem
  editingMain?: boolean
  website?: { project: BuilderProject; pageId: string; styles: string }
}>()

const zoom = defineModel<number | undefined>('zoom')
const pan = defineModel<{ x: number; y: number }>('pan', { required: true })

const {
  stage,
  freeRoamSurface,
  freeRoamButton,
  freeRoam,
  pointer,
  maxZoom,
  minZoom,
  scale,
  frameStyle,
  fitCanvas,
  stepZoom,
  toggleFreeRoam,
  navigateWheel,
  startGesture,
  changeGesture,
  endGesture,
  startPan,
  dragPan,
  endPan,
  navigateByKey,
  exitFreeRoam,
} = useCanvasViewport({
  width: () => props.width,
  height: () => props.height,
  zoom,
  pan,
})

const emit = defineEmits<{
  select: [id: string]
  navigate: [pageId: string]
  move: [id: string, target: DropTarget]
  insert: [item: LibraryItem, target: DropTarget]
  frameKeydown: [event: KeyboardEvent]
}>()

const canvasHeading = useTemplateRef('canvasHeading')
const canvasSurface = useTemplateRef('canvasSurface')
const websiteCanvas = useTemplateRef('websiteCanvas')

const { draggedId, dropTarget, startDrag, showDropTarget, leaveCanvas, finishDrag, dropComponent } =
  useCanvasDragDrop(props, {
    insert: (item, target) => emit('insert', item, target),
    move: forwardMove,
  })

function focusSelection() {
  if (websiteCanvas.value?.focusSelection()) {
    return
  }

  const focusTarget =
    canvasSurface.value?.querySelector<HTMLElement>('.select-action[aria-pressed="true"]') ??
    canvasHeading.value
  focusTarget?.focus()
}

defineExpose({ focusSelection })

function forwardMove(id: string, target: DropTarget) {
  emit('move', id, target)
}

function allowWebsiteDrop(event: DragEvent) {
  if (props.draggedLibraryItem && websiteCanvasDropTarget(props.nodes, event)) {
    event.preventDefault()
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy'
    }
  }
}

function insertIntoWebsite(event: DragEvent) {
  const item = props.draggedLibraryItem
  const target = item && websiteCanvasDropTarget(props.nodes, event)

  if (item && target) {
    event.preventDefault()
    emit('insert', item, target)
  }
}
</script>

<template>
  <section class="canvas workspace-canvas" aria-labelledby="canvas" @keydown.esc="exitFreeRoam">
    <div class="workspace-canvas-bar">
      <h2 id="canvas" ref="canvasHeading" class="m-0 text-sm font-semibold" tabindex="-1">
        Canvas
      </h2>
      <div class="workspace-canvas-tools">
        <span>{{ width }} × {{ height }}</span>
        <output aria-label="Canvas zoom" aria-live="off">{{ Math.round(scale * 100) }}%</output>
      </div>
    </div>

    <div ref="stage" class="workspace-canvas-stage">
      <WebsitePreview
        v-if="website"
        ref="websiteCanvas"
        v-bind="website"
        editable
        :width="width"
        :height="height"
        :zoom="scale"
        :style="frameStyle"
        :selected-id="selectedId"
        @select-layer="emit('select', $event)"
        @navigate="emit('navigate', $event)"
        @frame-keydown="emit('frameKeydown', $event)"
        @frame-dragover="allowWebsiteDrop"
        @frame-drop="insertIntoWebsite"
      />
      <BuilderViewport
        v-else
        class="workspace-canvas-frame"
        title="Page canvas"
        :width="width"
        :height="height"
        :styles="styles"
        :zoom="scale"
        :style="frameStyle"
        @frame-keydown="emit('frameKeydown', $event)"
      >
        <div
          ref="canvasSurface"
          class="min-w-0 grow"
          @dragstart="startDrag"
          @dragend="finishDrag"
          @dragover="showDropTarget"
          @dragleave="leaveCanvas"
          @drop="dropComponent"
        >
          <BuilderCanvasList
            :nodes="nodes"
            :viewport-width="width"
            :selected-id="selectedId"
            :dragged-id="draggedId"
            :drop-target="dropTarget"
            :fixed-root="editingMain"
            @select="emit('select', $event)"
            @move="forwardMove"
          />
        </div>
      </BuilderViewport>
      <div
        v-if="freeRoam"
        ref="freeRoamSurface"
        class="workspace-free-roam"
        :class="{ 'is-panning': pointer }"
        role="region"
        tabindex="-1"
        aria-label="Free roam canvas"
        aria-describedby="free-roam-instructions"
        @wheel="navigateWheel"
        @gesturestart="startGesture"
        @gesturechange="changeGesture"
        @gestureend="endGesture"
        @pointerdown="startPan"
        @pointermove="dragPan"
        @pointerup="endPan"
        @pointercancel="endPan"
        @lostpointercapture="endPan"
        @keydown="navigateByKey"
      ></div>
      <span id="free-roam-instructions" class="sr-only">
        Pinch to zoom. Drag or use two fingers or arrow keys to pan. Press plus or minus to zoom,
        zero to fit, or Escape to return to editing.
      </span>
      <div class="workspace-canvas-navigation" role="group" aria-label="Canvas navigation">
        <button
          type="button"
          aria-label="Zoom in"
          title="Zoom in"
          :disabled="scale >= maxZoom"
          @click="stepZoom('in')"
        >
          <WorkspaceIcon name="zoomIn" />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          title="Zoom out"
          :disabled="scale <= minZoom"
          @click="stepZoom('out')"
        >
          <WorkspaceIcon name="zoomOut" />
        </button>
        <button
          type="button"
          aria-label="Fit canvas"
          title="Fit canvas"
          :aria-pressed="zoom === undefined"
          @click="fitCanvas"
        >
          <WorkspaceIcon name="fit" />
        </button>
        <button
          ref="freeRoamButton"
          type="button"
          aria-label="Free roam"
          title="Free roam · pinch to zoom, drag or scroll to pan"
          :aria-pressed="freeRoam"
          @click="toggleFreeRoam"
        >
          <WorkspaceIcon name="pan" />
        </button>
      </div>
    </div>
    <div class="sr-only" role="status">{{ canvasMessage }}</div>
  </section>
</template>
