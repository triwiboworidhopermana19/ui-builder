<script setup lang="ts">
import { onBeforeMount, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import { serializeProject, type BuilderProject } from '@ui-builder/project-preset'
import BuilderViewport from '../canvas/BuilderViewport.vue'
import { selectableWebsiteLayer, websiteLayerSelector } from '../canvas/website-canvas-interactions'
import {
  websitePreviewClose,
  websitePreviewReady,
  websitePreviewRequest,
} from './website-preview-messages'

const props = defineProps<{
  project: BuilderProject
  pageId: string
  width: number
  height: number
  styles: string
  editable?: boolean
  zoom?: number
  selectedId?: string
}>()

const emit = defineEmits<{
  close: []
  selectLayer: [id: string]
  navigate: [pageId: string]
  frameKeydown: [event: KeyboardEvent]
  frameDragover: [event: DragEvent]
  frameDrop: [event: DragEvent]
}>()

const viewport = useTemplateRef('viewport')
const previewUrl = import.meta.env.BASE_URL + 'index.html?website-preview'
const url = props.editable ? previewUrl + '&website-canvas' : previewUrl
let ready = false
let listeners: AbortController | undefined
let selectionStyle: HTMLStyleElement | undefined

function updateSelection() {
  if (!selectionStyle) {
    return
  }

  const id = props.selectedId
  selectionStyle.textContent = id
    ? `${websiteLayerSelector(id)} { outline: 2px solid var(--accent, #5043bd); outline-offset: -2px; }`
    : ''
}

function reportNavigation(frame: Window) {
  const hash = frame.location.hash
  if (!hash.startsWith('#/')) {
    return
  }

  const [slug] = hash.slice(2).split('?')
  const target = props.project.pages.find((page) => page.slug === slug)

  if (target && (!props.editable || target.id !== props.pageId)) {
    emit('navigate', target.id)
  }
}

function connectFrame(frame: Window) {
  listeners?.abort()
  listeners = new AbortController()

  const options = { signal: listeners.signal }
  frame.addEventListener('hashchange', () => reportNavigation(frame), options)
  if (!props.editable) {
    return
  }

  const document = frame.document
  selectionStyle = document.createElement('style')
  document.head.append(selectionStyle)

  document.addEventListener(
    'click',
    (event) => {
      const id = selectableWebsiteLayer(event)
      if (id) {
        emit('selectLayer', id)
      }
    },
    { ...options, capture: true },
  )

  document.addEventListener('keydown', (event) => emit('frameKeydown', event), options)
  document.addEventListener('dragover', (event) => emit('frameDragover', event), options)
  document.addEventListener('drop', (event) => emit('frameDrop', event), options)
  updateSelection()
}

function sendProject() {
  const frame = viewport.value?.contentWindow()

  if (!ready || !frame) {
    return
  }

  const project = serializeProject(props.project)
  frame.postMessage(websitePreviewRequest(project, props.pageId, props.styles), location.origin)
}

function receive(event: MessageEvent<unknown>) {
  const frame = viewport.value?.contentWindow()

  if (!frame || event.source !== frame || event.origin !== location.origin) {
    return
  }

  if (event.data === websitePreviewReady) {
    ready = true
    connectFrame(frame)
    sendProject()
  } else if (event.data === websitePreviewClose) {
    emit('close')
  }
}

function focusSelection() {
  const frame = viewport.value?.contentWindow()
  const id = props.selectedId
  const layer = id && ready && frame?.document.querySelector<HTMLElement>(websiteLayerSelector(id))

  if (!layer) {
    return false
  }

  if (!layer.hasAttribute('tabindex')) {
    layer.tabIndex = -1
  }
  layer.focus({ preventScroll: true })

  return true
}

defineExpose({ focusSelection })

if (props.editable) {
  watch(() => props.selectedId, updateSelection)
  watch([() => props.project, () => props.pageId, () => props.styles], sendProject, { deep: true })
}

onBeforeMount(() => window.addEventListener('message', receive))
onBeforeUnmount(() => {
  listeners?.abort()
  window.removeEventListener('message', receive)
})
</script>

<template>
  <BuilderViewport
    ref="viewport"
    :class="editable ? 'workspace-canvas-frame' : 'workspace-preview-stage'"
    :title="editable ? 'Page canvas' : 'Website preview'"
    :source="url"
    :width="width"
    :height="height"
    :zoom="zoom"
  />
</template>
