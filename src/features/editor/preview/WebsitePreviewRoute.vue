<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { readProjectJson } from '@ui-builder/project-preset'
import { editorExtensions } from '../builder-extensions'
import {
  readWebsitePreviewRequest,
  websitePreviewClose,
  websitePreviewReady,
} from './website-preview-messages'
import { renderWebsite } from './website-renderer'
import { mountWebsiteRuntime } from './website-runtime'
import type { WebsitePresentation } from './website-presentation'

const props = defineProps<{ presentation?: WebsitePresentation; editing?: boolean }>()

const root = useTemplateRef('root')
const site = shallowRef<Awaited<ReturnType<typeof renderWebsite>>>()
const route = ref('')
const error = ref('')

let requestId = 0
let stylesheet: HTMLStyleElement | undefined

function readRoute() {
  if (!props.editing && location.hash.startsWith('#/')) {
    route.value = location.hash.slice(2)
  }
}

function handleKey(event: KeyboardEvent) {
  if (
    !props.editing &&
    event.key === 'Escape' &&
    !event.defaultPrevented &&
    !document.querySelector('dialog:modal')
  ) {
    window.parent.postMessage(websitePreviewClose, location.origin)
  }
}

async function renderProject(message: unknown) {
  const request = readWebsitePreviewRequest(message)

  if (!request) {
    return
  }

  const id = ++requestId

  try {
    const saved = readProjectJson(request.project, editorExtensions)

    if (!saved) {
      throw new Error('The project could not be read.')
    }

    const canvasPageId = props.editing ? request.pageId : undefined
    const rendered = await renderWebsite(saved.project, request.styles, canvasPageId)

    if (id !== requestId || !stylesheet) {
      return
    }

    const entry = rendered.pages.find(({ page }) => page.id === request.pageId)
    const initial = entry?.page.slug ?? rendered.home

    history.replaceState(null, '', '#/' + initial)
    error.value = ''
    route.value = initial
    site.value = rendered
  } catch (cause) {
    if (id === requestId) {
      error.value = cause instanceof Error ? cause.message : 'The website could not be rendered.'
    }
  }
}

function handleMessage(event: MessageEvent<unknown>) {
  if (event.origin !== location.origin || event.source !== window.parent) {
    return
  }

  void renderProject(event.data)
}

watch(
  [site, route],
  async ([rendered, url], previous, onCleanup) => {
    const element = root.value

    if (!rendered || !element || !stylesheet) {
      return
    }

    const [slug] = url.split('?')
    const entry =
      rendered.pages.find(({ page }) => page.slug === slug) ??
      rendered.pages.find(({ page }) => page.slug === rendered.home)

    if (!entry) {
      return
    }

    const controller = new AbortController()
    onCleanup(() => controller.abort())

    const scrollPosition = { left: window.scrollX, top: window.scrollY }

    // The shared HTML serializer escapes authored text and attributes before parsing.
    const template = document.createElement('template')
    template.innerHTML = entry.markup

    element.replaceChildren(template.content)
    const presentation =
      props.presentation && element.querySelector(props.presentation.selector)
        ? props.presentation
        : undefined

    stylesheet.textContent = [rendered.styles, presentation?.styles].filter(Boolean).join('\n')
    element.dataset.exportProject = rendered.storageKey
    document.title = entry.page.title
    if (!props.editing) {
      window.scrollTo(0, 0)
      if (previous[0]) {
        element.querySelector('main')?.focus({ preventScroll: true })
      }
    }

    try {
      await mountWebsiteRuntime(element, entry.root, rendered.runtimes, controller.signal)
      if (!controller.signal.aborted) {
        presentation?.mount(element, controller.signal, Boolean(props.editing))
        if (props.editing) {
          window.scrollTo(scrollPosition)
        }
      }
    } catch {
      if (!controller.signal.aborted) {
        error.value = 'Some website interactions could not load.'
      }
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  stylesheet = document.createElement('style')
  document.head.append(stylesheet)

  window.addEventListener('hashchange', readRoute)
  window.addEventListener('message', handleMessage)
  window.addEventListener('keydown', handleKey)

  window.parent.postMessage(websitePreviewReady, location.origin)
})

onBeforeUnmount(() => {
  requestId++
  stylesheet?.remove()

  window.removeEventListener('hashchange', readRoute)
  window.removeEventListener('message', handleMessage)
  window.removeEventListener('keydown', handleKey)
})
</script>

<template>
  <p v-if="error" role="alert">{{ error }}</p>
  <p v-else-if="!site" role="status">Loading website preview…</p>
  <div ref="root" />
</template>
