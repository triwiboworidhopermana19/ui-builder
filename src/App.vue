<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { productSharePrefix } from '@ui-builder/commerce/navigation'
import type { BuilderProject } from '@ui-builder/project-preset'
import type { EditorPanels } from './features/editor/editor-panels'
import type { EditorGuideTarget } from './features/editor/editor-guide'
import type { WebsitePresentation } from './features/editor/preview/website-presentation'

defineProps<{
  initialProject?: BuilderProject
  storageScope?: string
  temporaryCanvas?: boolean
  websitePresentation?: WebsitePresentation
  panels?: EditorPanels
  guideTarget?: EditorGuideTarget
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
    :storage-scope="storageScope"
    :temporary-canvas="temporaryCanvas"
    :website-presentation="websitePresentation"
    :panels="panels"
    :guide-target="guideTarget"
  />
</template>
