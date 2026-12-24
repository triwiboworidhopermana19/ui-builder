<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import viewportStyles from '../../../style.css?inline'

const props = defineProps<{
  title: string
  width: number
  height: number
  zoom?: number
  styles?: string
  source?: string
}>()

const emit = defineEmits<{
  frameKeydown: [event: KeyboardEvent]
  frameReady: []
}>()

const stage = useTemplateRef('stage')
const widthProbe = useTemplateRef('widthProbe')
const frame = useTemplateRef('frame')
const frameBody = shallowRef<HTMLElement>()
const availableWidth = ref<number>()

const scale = computed(
  () => props.zoom ?? Math.min(1, (availableWidth.value ?? props.width) / props.width),
)

const frameHtml =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>'

let observer: ResizeObserver | undefined
let frameStylesheet: HTMLStyleElement | undefined

function handleFrameKey(event: KeyboardEvent) {
  emit('frameKeydown', event)
}

async function connectFrame() {
  if (props.source) {
    emit('frameReady')

    return
  }

  frameBody.value?.ownerDocument.removeEventListener('keydown', handleFrameKey)
  const frameDocument = frame.value?.contentDocument

  if (!frameDocument?.body) {
    return
  }

  const stylesheet = frameDocument.createElement('style')
  stylesheet.textContent = viewportStyles + (props.styles ?? '')
  frameDocument.head.append(stylesheet)
  frameStylesheet = stylesheet
  frameDocument.title = props.title
  frameDocument.addEventListener('keydown', handleFrameKey)
  frameBody.value = frameDocument.body
  await nextTick()

  if (frameBody.value === frameDocument.body && frame.value) {
    emit('frameReady')
  }
}

watch(
  () => props.styles,
  (styles) => {
    if (frameStylesheet) {
      frameStylesheet.textContent = viewportStyles + (styles ?? '')
    }
  },
)

onMounted(() => {
  const probe = widthProbe.value

  if (!probe) {
    return
  }

  availableWidth.value = probe.getBoundingClientRect().width
  observer = new ResizeObserver(([entry]) => {
    availableWidth.value = entry.contentRect.width
  })
  observer.observe(probe)
})

function focusPage(focusCatalog = false) {
  if (focusCatalog) {
    const catalog = frameBody.value?.querySelector<HTMLElement>('[data-storefront-catalog]')
    if (catalog) {
      catalog.focus({ preventScroll: true })
      catalog.scrollIntoView({ behavior: 'instant', block: 'start' })

      return
    }
  }

  frame.value?.contentWindow?.scrollTo(0, 0)
  const main = frameBody.value?.querySelector('main')
  main?.focus({ preventScroll: true })
}

function readScrollPosition() {
  const view = frame.value?.contentWindow

  return {
    frame: { top: view?.scrollY ?? 0, left: view?.scrollX ?? 0 },
    stage: { top: stage.value?.scrollTop ?? 0, left: stage.value?.scrollLeft ?? 0 },
  }
}

function restoreScrollPosition(position: ReturnType<typeof readScrollPosition>) {
  frame.value?.contentWindow?.scrollTo({ ...position.frame, behavior: 'instant' })
  stage.value?.scrollTo({ ...position.stage, behavior: 'instant' })
}

function contentWindow() {
  return frame.value?.contentWindow
}

defineExpose({ focusPage, readScrollPosition, restoreScrollPosition, contentWindow })

onBeforeUnmount(() => {
  observer?.disconnect()
  frameBody.value?.ownerDocument.removeEventListener('keydown', handleFrameKey)
})
</script>

<template>
  <div ref="stage">
    <!-- Measure width independently of the scaled frame's height. -->
    <div ref="widthProbe" class="h-0" aria-hidden="true"></div>
    <div
      class="page-frame relative mx-auto overflow-hidden rounded-xl bg-white ring-1 ring-edge"
      :style="{ width: `${width * scale}px`, height: `${height * scale}px` }"
    >
      <iframe
        ref="frame"
        :title="title"
        class="absolute top-0 left-0 block origin-top-left border-0"
        :sandbox="
          source
            ? 'allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox'
            : 'allow-same-origin allow-popups allow-popups-to-escape-sandbox'
        "
        :src="source"
        :srcdoc="source ? undefined : frameHtml"
        :style="{ width: `${width}px`, height: `${height}px`, transform: `scale(${scale})` }"
        @load="connectFrame"
      />
    </div>

    <Teleport v-if="frameBody" :to="frameBody">
      <main
        :aria-label="title"
        tabindex="-1"
        class="flex min-h-screen min-w-0 flex-col bg-white p-[clamp(1rem,3vw,2.5rem)]"
      >
        <slot />
      </main>
    </Teleport>
  </div>
</template>
