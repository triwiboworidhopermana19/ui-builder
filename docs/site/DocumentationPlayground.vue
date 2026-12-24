<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import DocumentationEditorDialog from './DocumentationEditorDialog.vue'
import { exampleDocument, renderExample } from './playground-renderer'

const props = defineProps<{ initial: unknown; exampleId: string; editorUrl: URL }>()
const source = JSON.stringify(props.initial, null, 2)
const activePanel = ref<'preview' | 'source'>('preview')
const result = shallowRef<Awaited<ReturnType<typeof renderExample>>>()
const pageId = ref('')
const mobile = ref(false)
const error = ref('')
const copyMessage = ref('')
const loading = ref(true)
let focusDestination = false
let previewSizeObserver: ResizeObserver | undefined

const selectedPage = computed(() => result.value?.pages.find((page) => page.id === pageId.value))
const preview = computed(() => {
  if (selectedPage.value && result.value) {
    return exampleDocument(selectedPage.value.markup, result.value.styles)
  }

  return ''
})

onMounted(async () => {
  try {
    const example = await renderExample(source)

    pageId.value = example.home
    result.value = example
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'The example could not render.'
  } finally {
    loading.value = false
  }
})

onUnmounted(() => previewSizeObserver?.disconnect())

async function copySource() {
  try {
    await navigator.clipboard.writeText(source)
    copyMessage.value = 'JSON copied.'
  } catch {
    copyMessage.value = 'Select the JSON and copy it with your keyboard.'
  }
}

function fitPreview(frame: HTMLIFrameElement, main: HTMLElement) {
  const resize = () => {
    const height = Math.ceil(main.getBoundingClientRect().height)

    if (height > 0) {
      frame.style.setProperty('--docs-example-content-height', `${height}px`)
    }
  }

  previewSizeObserver = new ResizeObserver(resize)
  previewSizeObserver.observe(main, { box: 'border-box' })
  resize()
}

function connectPreview(event: Event) {
  previewSizeObserver?.disconnect()

  const frame = event.currentTarget as HTMLIFrameElement
  const previewDocument = frame.contentDocument

  if (!previewDocument) {
    return
  }

  const main = previewDocument.querySelector('main')

  if (main) {
    fitPreview(frame, main)
  }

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
    main?.focus()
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
        <label v-if="result && result.pages.length > 1">
          Page
          <select v-model="pageId">
            <option v-for="page in result.pages" :key="page.id" :value="page.id">
              {{ page.title }}
            </option>
          </select>
        </label>
        <div class="docs-playground-width" role="group" aria-label="Preview width">
          <button type="button" :aria-pressed="!mobile" @click="mobile = false">Full width</button>
          <button type="button" :aria-pressed="mobile" @click="mobile = true">Mobile</button>
        </div>
      </div>
      <DocumentationEditorDialog :example-id="exampleId" :editor-url="editorUrl" />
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

    <div v-show="activePanel === 'preview'" :aria-busy="loading">
      <iframe
        v-if="preview"
        title="Example preview"
        sandbox="allow-same-origin"
        :data-mobile="mobile"
        :srcdoc="preview"
        @load="connectPreview"
      />
      <p v-else-if="loading" class="docs-playground-note" role="status">Loading preview…</p>
    </div>
  </section>
</template>
