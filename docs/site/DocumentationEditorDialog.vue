<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { playgroundWalkthrough } from './playground-walkthroughs'
import { useWalkthroughSpotlight } from './use-walkthrough-spotlight'

const props = defineProps<{
  exampleId: string
  editorUrl: URL
  pageId?: string
  homePageId?: string
  viewport?: 'Desktop' | 'Tablet' | 'Mobile'
  viewportWidth?: number
  hideLaunch?: boolean
}>()
const dialog = useTemplateRef('dialog')
const launch = useTemplateRef('launch')
const frame = useTemplateRef('frame')
const workspace = useTemplateRef('workspace')
const card = useTemplateRef('card')
const instruction = useTemplateRef('instruction')
const showGuideButton = useTemplateRef('showGuideButton')
const source = ref('')
const session = ref(0)
const needsServer = ref(false)
const guideFocus = ref<string>()
const activeWalkthrough = computed(() => playgroundWalkthrough(props.exampleId, guideFocus.value))
const stepIndex = ref(0)
const activeStep = computed(() => activeWalkthrough.value?.steps[stepIndex.value])
const stepFocus = computed(() => activeStep.value?.[2])
const completedSteps = ref<string[]>([])
const canAdvance = computed(
  () =>
    !activeWalkthrough.value?.advanceOnCompletion ||
    completedSteps.value.includes(stepFocus.value ?? ''),
)
const lastStep = computed(
  () => stepIndex.value === (activeWalkthrough.value?.steps.length ?? 0) - 1,
)
const walkthroughOpen = ref(false)
const walkthroughFinished = ref(false)
const hasSpotlightTour = computed(() => walkthroughOpen.value && Boolean(activeStep.value))
const { spotlightStyle, cardStyle, reacquire } = useWalkthroughSpotlight({
  workspace,
  frame,
  card,
  active: hasSpotlightTour,
})
const startsOnHome = computed(
  () => !props.homePageId || !props.pageId || props.pageId === props.homePageId,
)
let opener: HTMLElement | undefined
let editorFocus: string | undefined

function showStep(index: number) {
  walkthroughFinished.value = false
  stepIndex.value = index
  instruction.value?.scrollTo({ top: 0 })
}

function activateStep(index: number) {
  showStep(index)

  if (stepFocus.value) {
    editorFocus = stepFocus.value
    focusGuide()
  }
}

function startEditor() {
  completedSteps.value = []
  const url = new URL(props.editorUrl)
  url.searchParams.set('example', props.exampleId)
  if (editorFocus) {
    url.searchParams.set('focus', editorFocus)
    if (editorFocus !== guideFocus.value) {
      url.searchParams.set('walkthrough', '1')
    }
  }
  if (props.pageId) {
    url.searchParams.set('page', props.pageId)
  }

  if (props.viewport) {
    url.searchParams.set('viewport', props.viewport)
  }

  if (props.viewportWidth) {
    url.searchParams.set('width', String(props.viewportWidth))
  }

  source.value = url.href
  session.value++
}

function receiveGuideProgress(event: MessageEvent) {
  if (event.origin !== props.editorUrl.origin || event.source !== frame.value?.contentWindow) {
    return
  }

  if (event.data?.type === 'documentation-guide-progress' && Array.isArray(event.data.completed)) {
    const awaitingCompletion =
      walkthroughOpen.value && activeWalkthrough.value?.advanceOnCompletion && !canAdvance.value
    completedSteps.value = event.data.completed

    if (awaitingCompletion && canAdvance.value) {
      advanceWalkthrough(true)
    }
  }
}

onMounted(() => window.addEventListener('message', receiveGuideProgress))
onUnmounted(() => window.removeEventListener('message', receiveGuideProgress))

function resetEditor() {
  showStep(0)
  walkthroughOpen.value = true
  editorFocus = startsOnHome.value ? (stepFocus.value ?? guideFocus.value) : undefined
  startEditor()
}

function focusGuide() {
  if (editorFocus && walkthroughOpen.value) {
    reacquire()
    frame.value?.contentWindow?.postMessage(
      {
        type: 'documentation-guide-focus',
        focus: editorFocus,
        showInstruction: editorFocus === guideFocus.value,
      },
      props.editorUrl.origin,
    )
  }
}

async function hideWalkthrough() {
  walkthroughOpen.value = false
  await nextTick()
  showGuideButton.value?.focus()
}

function resumeWalkthrough() {
  walkthroughOpen.value = true
  activateStep(stepIndex.value)
}

function advanceWalkthrough(automatic = false) {
  if (!lastStep.value) {
    activateStep(stepIndex.value + 1)

    return
  }

  if (automatic) {
    walkthroughFinished.value = true
    walkthroughOpen.value = false
  } else {
    void hideWalkthrough()
  }
}

function editorClosed() {
  walkthroughOpen.value = false
  opener?.focus()
}

function openEditor(trigger?: HTMLElement, focus?: string) {
  if (location.protocol === 'file:') {
    needsServer.value = true

    return
  }

  opener = trigger ?? launch.value ?? undefined
  const previousWalkthrough = activeWalkthrough.value
  guideFocus.value = focus
  const linkedStep = focus
    ? (activeWalkthrough.value?.steps.findIndex(([, , target]) => target === focus) ?? -1)
    : -1

  if (linkedStep >= 0) {
    showStep(linkedStep)
  } else if (previousWalkthrough !== activeWalkthrough.value) {
    showStep(0)
  }

  editorFocus = focus ?? (startsOnHome.value ? stepFocus.value : undefined)

  if (!source.value) {
    startEditor()
  }

  walkthroughOpen.value = true
  dialog.value?.showModal()
  focusGuide()
}

defineExpose({ openEditor })
</script>

<template>
  <button
    v-if="!hideLaunch"
    ref="launch"
    class="docs-editor-launch"
    type="button"
    aria-haspopup="dialog"
    @click="openEditor()"
  >
    Try in Builder
  </button>
  <dialog
    ref="dialog"
    class="docs-editor-dialog"
    aria-label="UI Builder playground"
    @close="editorClosed"
  >
    <div class="docs-editor-shell">
      <header class="docs-editor-header">
        <h2>UI Builder playground</h2>
        <span v-if="walkthroughFinished && !walkthroughOpen" role="status">
          Walkthrough complete
        </span>
        <div class="docs-editor-actions">
          <button
            v-if="activeStep && !walkthroughOpen"
            ref="showGuideButton"
            type="button"
            @click="resumeWalkthrough"
          >
            Show walkthrough
          </button>
          <button type="button" @click="resetEditor">Reset example</button>
          <button type="button" autofocus @click="dialog?.close()">Close editor</button>
        </div>
      </header>
      <div ref="workspace" class="docs-editor-workspace">
        <iframe
          v-if="source"
          :key="session"
          ref="frame"
          class="docs-editor-frame"
          title="Builder workspace"
          :src="source"
          @load="focusGuide"
        />
        <div
          v-if="hasSpotlightTour && spotlightStyle"
          class="docs-editor-spotlight"
          :style="spotlightStyle"
          aria-hidden="true"
        />
        <section
          v-if="hasSpotlightTour && activeWalkthrough && activeStep"
          ref="card"
          class="docs-editor-walkthrough"
          :aria-label="activeWalkthrough.title"
          :style="cardStyle"
        >
          <header class="docs-editor-walkthrough-header">
            <p role="status">Step {{ stepIndex + 1 }} of {{ activeWalkthrough.steps.length }}</p>
            <button
              type="button"
              aria-label="Hide walkthrough"
              class="docs-editor-walkthrough-close"
              @click="hideWalkthrough"
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <h3>
            <button class="docs-editor-step-title" type="button" @click="activateStep(stepIndex)">
              {{ activeStep[0] }}
            </button>
          </h3>
          <p ref="instruction" class="docs-editor-step-instruction">
            <template
              v-for="(part, partIndex) in activeStep[1].split(/(`[^`]+`)/)"
              :key="partIndex"
            >
              <code v-if="partIndex % 2" class="docs-inline-code">{{ part.slice(1, -1) }}</code>
              <template v-else>{{ part }}</template>
            </template>
          </p>
          <nav class="docs-editor-step-navigation" aria-label="Walkthrough steps">
            <button type="button" :disabled="stepIndex === 0" @click="activateStep(stepIndex - 1)">
              Back
            </button>
            <button
              type="button"
              class="docs-editor-step-next"
              :disabled="!canAdvance"
              @click="advanceWalkthrough()"
            >
              {{ lastStep ? 'Done' : 'Next' }}
            </button>
          </nav>
        </section>
      </div>
    </div>
  </dialog>
  <p v-if="needsServer" class="docs-editor-server-note" role="status">
    Serve this folder over HTTP to open the editor. From the extracted folder, run
    <code>python3 -m http.server 8080 --bind 127.0.0.1</code>
    and open <a href="http://127.0.0.1:8080">localhost:8080</a>.
  </p>
</template>
