<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useTemplateRef } from 'vue'
import {
  websitePreviewReady,
  websitePreviewRequest,
} from '../../src/features/editor/preview/website-preview-messages'
import DocumentationEditorDialog from './DocumentationEditorDialog.vue'
import { exampleDocument, readExampleProject, renderExample } from './playground-renderer'

const props = defineProps<{
  initial: unknown
  exampleId: string
  editorUrl: URL
}>()
const source = JSON.stringify(props.initial, null, 2)
const hosted = location.protocol === 'http:' || location.protocol === 'https:'
const previewUrl = new URL(props.editorUrl)
previewUrl.searchParams.set('website-preview', '')
const activePanel = ref<'preview' | 'source'>('preview')
const result = shallowRef<Awaited<ReturnType<typeof renderExample>>>()
const pages = shallowRef<{ id: string; slug: string; title: string }[]>([])
const homePageId = ref('')
const pageId = ref('')
const mobile = ref(false)
const error = ref('')
const copyMessage = ref('')
const loading = ref(true)
const pageMenu = useTemplateRef('pageMenu')
const pageMenuTrigger = useTemplateRef('pageMenuTrigger')
const editorDialog = useTemplateRef('editorDialog')
const previewFrame = useTemplateRef('previewFrame')
const previewViewport = useTemplateRef('previewViewport')
const availableWidth = ref(0)
const previewContentHeight = ref(0)
let focusDestination = false
let contentObserver: ResizeObserver | undefined
let viewportObserver: ResizeObserver | undefined
let pageObserver: MutationObserver | undefined
let observedPage: HTMLElement | undefined

defineExpose({
  openEditor(trigger: HTMLElement, focus: string) {
    editorDialog.value?.openEditor(trigger, focus)
  },
})

const selectedPage = computed(() => pages.value.find((page) => page.id === pageId.value))
const previewWidth = computed(() => {
  if (mobile.value) {
    return Math.min(390, availableWidth.value)
  }

  return availableWidth.value
})

const previewSize = computed(() => ({
  '--docs-preview-width': previewWidth.value ? `${previewWidth.value}px` : undefined,
  '--docs-preview-height': previewContentHeight.value
    ? `${previewContentHeight.value}px`
    : undefined,
}))

const editorViewport = computed(() => {
  if (mobile.value || (previewWidth.value > 0 && previewWidth.value <= 640)) {
    return 'Mobile'
  }

  return previewWidth.value > 0 && previewWidth.value <= 1024 ? 'Tablet' : 'Desktop'
})
const preview = computed(() => {
  const offlinePage = result.value?.pages.find((page) => page.id === pageId.value)

  if (offlinePage && result.value) {
    return exampleDocument(offlinePage.markup, result.value.styles)
  }

  return ''
})

onMounted(async () => {
  if (hosted) {
    window.addEventListener('message', loadHostedPreview)
  }

  if (previewViewport.value) {
    viewportObserver = new ResizeObserver(measureViewport)
    viewportObserver.observe(previewViewport.value)
    measureViewport()
  }

  try {
    if (hosted) {
      const project = readExampleProject(source)
      pages.value = project.pages.map(({ id, slug, name }) => ({ id, slug, title: name }))
      homePageId.value = project.homePageId
    } else {
      const example = await renderExample(source)
      result.value = example
      pages.value = example.pages
      homePageId.value = example.home
    }
    pageId.value = homePageId.value
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'The example could not render.'
  }

  loading.value = hosted && !error.value
})

onUnmounted(() => {
  window.removeEventListener('message', loadHostedPreview)
  contentObserver?.disconnect()
  viewportObserver?.disconnect()
  pageObserver?.disconnect()
})

function loadHostedPreview(event: MessageEvent<unknown>) {
  const frame = previewFrame.value?.contentWindow

  if (
    !frame ||
    event.source !== frame ||
    event.origin !== previewUrl.origin ||
    event.data !== websitePreviewReady
  ) {
    return
  }

  frame.postMessage(
    websitePreviewRequest(source, pageId.value, '.export-page { min-height: 0; }'),
    previewUrl.origin,
  )
}

async function copySource() {
  try {
    await navigator.clipboard.writeText(source)
    copyMessage.value = 'JSON copied.'
  } catch {
    copyMessage.value = 'Select the JSON and copy it with your keyboard.'
  }
}

function measureViewport() {
  const viewport = previewViewport.value

  if (!viewport?.clientWidth) {
    return
  }

  availableWidth.value = viewport.clientWidth
}

function observePageHeight(main: HTMLElement) {
  const measure = () => {
    const height = Math.ceil(main.getBoundingClientRect().height)

    if (height > 0) {
      previewContentHeight.value = height
    }
  }

  contentObserver = new ResizeObserver(measure)
  contentObserver.observe(main, { box: 'border-box' })
  measure()
}

function closePageMenu() {
  if (pageMenu.value?.open) {
    pageMenu.value.open = false
    pageMenuTrigger.value?.focus()
  }
}

function leavePageMenu(event: FocusEvent) {
  const destination = event.relatedTarget

  if (destination instanceof Element && pageMenu.value?.contains(destination)) {
    return
  }

  if (pageMenu.value) {
    pageMenu.value.open = false
  }
}

function selectPage(id: string) {
  pageId.value = id
  closePageMenu()

  const frame = previewFrame.value?.contentWindow

  if (hosted && frame && selectedPage.value && !loading.value) {
    frame.location.hash = '#/' + selectedPage.value.slug
  }
}

function connectHostedPreview() {
  const document = previewFrame.value?.contentDocument

  if (!document?.body) {
    return
  }

  function syncPage() {
    const alert = document?.querySelector('#app > [role="alert"]')
    if (alert?.textContent) {
      error.value = alert.textContent
      loading.value = false
    }

    const main = document?.querySelector<HTMLElement>('main[data-export-page]')
    if (!main || main === observedPage) {
      return
    }

    observedPage = main
    loading.value = false
    const page = pages.value.find(({ slug }) => slug === main.dataset.exportPage)
    if (page) {
      pageId.value = page.id
    }

    contentObserver?.disconnect()
    observePageHeight(main)
  }

  pageObserver?.disconnect()
  pageObserver = new MutationObserver(syncPage)
  pageObserver.observe(document.body, { childList: true, subtree: true })
  syncPage()
}

function connectPreview(event: Event) {
  contentObserver?.disconnect()

  const frame = event.currentTarget as HTMLIFrameElement
  const previewDocument = frame.contentDocument

  if (!previewDocument) {
    return
  }

  const main = previewDocument.querySelector('main')

  if (main) {
    observePageHeight(main)
  }

  previewViewport.value?.scrollTo(0, 0)
  previewDocument.scrollingElement?.scrollTo(0, 0)

  // The frame allows DOM access to route its links. Its sandbox still blocks scripts.
  previewDocument.addEventListener('click', (event) => {
    const target = event.target as Element | null
    const href = target?.closest('a[data-page-link]')?.getAttribute('href')
    const slug = href?.slice(1).split('?')[0]
    const destination = result.value?.pages.find((page) => page.slug === slug)

    if (destination) {
      event.preventDefault()

      if (destination.id !== pageId.value) {
        focusDestination = true
        pageId.value = destination.id
      }
    }
  })

  if (focusDestination) {
    focusDestination = false
    main?.setAttribute('tabindex', '-1')
    main?.focus({ preventScroll: true })
  }
}
</script>

<template>
  <section class="docs-playground" aria-label="Live example">
    <div class="docs-playground-bar">
      <div class="docs-playground-tabs" role="group" aria-label="Example panel">
        <button
          type="button"
          :aria-pressed="activePanel === 'preview'"
          @click="activePanel = 'preview'"
        >
          Preview
        </button>
        <button
          type="button"
          :aria-pressed="activePanel === 'source'"
          @click="activePanel = 'source'"
        >
          Source
        </button>
      </div>
      <div v-if="activePanel === 'source'" class="docs-playground-actions">
        <span>JSON</span>
        <button type="button" @click="copySource">Copy JSON</button>
      </div>
      <div v-else class="docs-playground-preview-actions">
        <details
          v-if="pages.length > 1"
          ref="pageMenu"
          class="docs-playground-page"
          @focusout="leavePageMenu"
          @keydown.esc.stop.prevent="closePageMenu"
        >
          <summary ref="pageMenuTrigger">
            <span>Page</span>
            <strong>{{ selectedPage?.title }}</strong>
          </summary>
          <div class="docs-playground-pages" role="group" aria-label="Example pages">
            <button
              v-for="page in pages"
              :key="page.id"
              type="button"
              :aria-current="page.id === pageId ? 'page' : undefined"
              @click="selectPage(page.id)"
            >
              {{ page.title }}
            </button>
          </div>
        </details>
        <div class="docs-playground-width" role="group" aria-label="Preview width">
          <button type="button" :aria-pressed="!mobile" @click="mobile = false">Full width</button>
          <button type="button" :aria-pressed="mobile" @click="mobile = true">Mobile</button>
        </div>
      </div>
      <DocumentationEditorDialog
        ref="editorDialog"
        :example-id="exampleId"
        :editor-url="editorUrl"
        :page-id="pageId"
        :home-page-id="homePageId"
        :viewport="editorViewport"
        :viewport-width="previewWidth"
      />
    </div>

    <p v-if="error" class="docs-playground-error" role="alert">{{ error }}</p>
    <div v-show="activePanel === 'source'">
      <p v-if="copyMessage" class="docs-playground-note" role="status">{{ copyMessage }}</p>
      <pre
        class="docs-playground-source"
        tabindex="0"
        role="region"
        aria-label="Builder JSON source"
      ><code>{{ source }}</code></pre>
    </div>

    <div
      v-show="activePanel === 'preview'"
      ref="previewViewport"
      class="docs-playground-viewport"
      role="region"
      aria-label="Rendered example"
      tabindex="0"
      :aria-busy="loading"
      :data-mobile="mobile"
      :data-hosted="hosted"
    >
      <iframe
        v-if="hosted && selectedPage"
        ref="previewFrame"
        title="Example preview"
        :src="previewUrl.href"
        :style="previewSize"
        @load="connectHostedPreview"
      />
      <iframe
        v-else-if="preview"
        title="Example preview"
        sandbox="allow-same-origin"
        :srcdoc="preview"
        :style="previewSize"
        @load="connectPreview"
      />
      <p v-else-if="loading" class="docs-playground-note" role="status">Loading preview…</p>
    </div>
  </section>
</template>
