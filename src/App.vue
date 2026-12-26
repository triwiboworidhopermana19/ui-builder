<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { productSharePrefix } from '@ui-builder/commerce/navigation'
import type { BuilderProject } from '@ui-builder/project-preset'
import type { EditorPanels } from './features/editor/editor-panels'
import type { EditorGuideState, EditorGuideTarget } from './features/editor/editor-guide'
import type { WebsitePresentation } from './features/editor/preview/website-presentation'
import type { ViewportDevice } from './features/editor/canvas/viewport-devices'

defineProps<{
  initialProject?: BuilderProject
  initialPageId?: string
  initialViewport?: ViewportDevice
  storageScope?: string
  temporaryCanvas?: boolean
  websitePresentation?: WebsitePresentation
  panels?: EditorPanels
  guideTarget?: EditorGuideTarget
  reportGuideState?: (state: EditorGuideState) => void
}>()

const sharedProduct = window.location.hash.startsWith(productSharePrefix)
const params = new URLSearchParams(location.search)
const websitePreview = window.parent !== window && params.has('website-preview')
const BuilderEditor = defineAsyncComponent(() => import('./features/editor/BuilderEditor.vue'))
const WebsitePreviewRoute = defineAsyncComponent(
  () => import('./features/editor/preview/WebsitePreviewRoute.vue'),
)

const SharedProductPreview = defineAsyncComponent(
  () => import('./features/editor/preview/SharedProductRoute.vue'),
)
</script>

<template>
  <WebsitePreviewRoute
    v-if="websitePreview"
    :presentation="websitePresentation"
    :editing="params.has('website-canvas')"
  />
  <SharedProductPreview v-else-if="sharedProduct" />
  <BuilderEditor
    v-else
    :initial-project="initialProject"
    :initial-page-id="initialPageId"
    :initial-viewport="initialViewport"
    :storage-scope="storageScope"
    :temporary-canvas="temporaryCanvas"
    :website-presentation="websitePresentation"
    :panels="panels"
    :guide-target="guideTarget"
    :report-guide-state="reportGuideState"
  />
</template>
