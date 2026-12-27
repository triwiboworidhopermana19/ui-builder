<script setup lang="ts">
import { computed, TransitionGroup, useTemplateRef } from 'vue'
import type { ContainerProps } from '@ui-builder/project-preset/containerStyle'
import { findLayoutNode, type DropTarget, type LayoutNode } from '@ui-builder/core/layout'
import { useDashboard } from '@ui-builder/dashboard-ui/dashboard-scope'
import { componentRegistry } from '../component-registry'
import { useCanvasCarousel } from './useCanvasCarousel'
import { useCanvasCatalog } from './useCanvasCatalog'
import { useCanvasListPresentation } from './useCanvasListPresentation'
import CarouselNavigation from './CarouselNavigation.vue'
import { vSkeletonLoading } from '../preview/skeleton-loading'
import CanvasLayerToolbar from './CanvasLayerToolbar.vue'

const props = defineProps<{
  nodes: LayoutNode[]
  viewportWidth: number
  preview?: boolean
  pickingLayer?: boolean
  pageRoot?: boolean
  showLoading?: boolean
  parentId?: string
  structureLocked?: boolean
  fixedRoot?: boolean
  containerStyle?: ContainerProps
  inlineGridStyle?: Record<string, string>
  selectedId?: string
  draggedId?: string
  dropTarget?: DropTarget
}>()

const emit = defineEmits<{
  select: [id: string]
  move: [id: string, target: DropTarget]
}>()

const {
  catalog,
  editorial,
  dense,
  storefrontCatalog,
  products,
  productCard,
  showListingNode,
  visibleCatalogNodes,
} = useCanvasCatalog(props)

const carouselViewport = useTemplateRef<HTMLElement>('carouselViewport')
const dashboard = useDashboard()

function showDashboardSection(node: LayoutNode) {
  if (!props.preview || node.type !== 'container' || !node.props.dashboardReportView) {
    return true
  }

  const view = dashboard?.value?.view.value
  return !view || view === node.props.dashboardReportView
}

const {
  carousel,
  carouselEvents,
  carouselId,
  carouselLabel,
  carouselPage,
  carouselPages,
  carouselSlides,
  carouselStyle,
  carouselTrack,
  carouselViewportEvents,
  autoplay,
  autoplayPaused,
  editingCarousel,
  editingTrack,
  isInactiveSlide,
  pauseAutoplay,
  previewCarousel,
  scrollingTrack,
  swipeNavigation,
  singleSlideIndex,
  slideTransition,
  slidesPerView,
  syncScrollPage,
} = useCanvasCarousel(props, carouselViewport, (id) => emit('select', id))

const listTag = computed(() => {
  if (slideTransition.value) {
    return TransitionGroup
  }

  return props.preview ? 'div' : 'ol'
})

const {
  canvasDropFlow,
  dashboardCards,
  dashboardGrid,
  dropIndex,
  gallery,
  horizontal,
  inlineScroll,
  insights,
  itemEditorClasses,
  itemLayoutClasses,
  listStyle,
  matchRowHeights,
  pageFooter,
  split,
  styledNodes,
} = useCanvasListPresentation(props, {
  catalog,
  dense,
  productCard,
  visibleCatalogNodes,
  carousel,
  carouselSlides,
  carouselStyle,
  singleSlideIndex,
  editingTrack,
})

const listLabel = computed(() => {
  if (carousel.value) {
    return carouselLabel.value
  }

  return !props.preview && props.parentId !== undefined ? 'Container contents' : undefined
})

const emptyMessage = computed(() => {
  if (dropIndex.value === 0) {
    return 'Drop to add the component.'
  }

  return props.parentId === undefined
    ? 'Drag or click a component to start building.'
    : 'Drop components here.'
})

function forwardMove(id: string, target: DropTarget) {
  emit('move', id, target)
}

function selectedSidebarLayer(node: LayoutNode) {
  const selected = props.selectedId
  if (!props.preview && selected && node.type === 'container' && node.props.layout === 'sidebar') {
    return findLayoutNode(node.children, selected)?.node.id
  }
}

function navigationDisclosureOpen(node: Extract<LayoutNode, { type: 'container' }>) {
  if (
    props.preview ||
    node.props.layout !== 'disclosure' ||
    props.containerStyle?.landmark !== 'nav'
  ) {
    return undefined
  }

  const selected = props.selectedId

  return Boolean(node.props.initiallyOpen || (selected && findLayoutNode(node.children, selected)))
}

function componentProps(node: LayoutNode) {
  if (node.type === 'container') {
    return {
      ...node.props,
      builderPreview: Boolean(props.preview),
      builderViewportWidth: props.viewportWidth,
      builderDisclosureOpen: navigationDisclosureOpen(node),
      sidebarId: node.id,
      sidebarSelectedLayer: selectedSidebarLayer(node),
      sidebarLabel:
        node.props.layout === 'sidebar'
          ? node.children.find((child) => child.type === 'heading')?.props.text
          : undefined,
    }
  }

  if (node.type === 'button' && props.containerStyle?.layout === 'sidebar') {
    return { ...node.props, dashboardNavigation: true }
  }

  return node.props
}

function selectNode(event: MouseEvent, id: string) {
  if (props.preview) {
    return
  }

  event.stopPropagation()
  emit('select', id)
}
</script>

<template>
  <div
    ref="carouselViewport"
    class="canvas-list-wrap"
    :class="[
      carouselTrack ? 'carousel-viewport' : 'contents',
      { 'carousel-scroll-viewport': scrollingTrack },
    ]"
    :tabindex="swipeNavigation && carouselPages > 1 ? 0 : undefined"
    :role="swipeNavigation ? 'group' : undefined"
    :aria-label="swipeNavigation ? carouselLabel : undefined"
    @scroll.passive="syncScrollPage"
    v-on="carouselViewportEvents"
  >
    <component
      :is="listTag"
      v-bind="slideTransition ?? {}"
      :id="carousel ? carouselId : undefined"
      :role="previewCarousel ? 'region' : undefined"
      :aria-roledescription="previewCarousel ? 'carousel' : undefined"
      :data-storefront-catalog="storefrontCatalog && preview ? '' : undefined"
      :tabindex="storefrontCatalog && preview ? -1 : undefined"
      :data-preview-page="preview && pageRoot ? '' : undefined"
      :data-drop-list="preview ? undefined : canvasDropFlow"
      :data-parent-id="preview ? undefined : parentId"
      :data-dashboard-navigation="dashboardGrid ? containerStyle?.dashboardNavigation : undefined"
      :data-slide-index="singleSlideIndex"
      class="canvas-items m-0 grid list-none gap-[0.65rem] p-0"
      :style="listStyle"
      :class="{
        'preview-page-with-footer': pageFooter,
        'auto-cols-[minmax(var(--builder-row-min-width,10rem),1fr)] grid-flow-col overflow-x-auto':
          horizontal,
        'items-start': horizontal && !matchRowHeights,
        'items-start min-[900px]:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]': split,
        'builder-split-match-heights': split && containerStyle?.matchRowHeights,
        'catalog-grid min-w-0 items-start': catalog,
        'catalog-custom-columns': catalog && containerStyle?.catalogColumns,
        'dashboard-grid': dashboardGrid,
        'dashboard-card-grid': dashboardCards,
        'dashboard-insights-grid': insights,
        'builder-toolbar-layout': containerStyle?.layout === 'toolbar',
        'builder-inline-layout': containerStyle?.layout === 'inline',
        'builder-inline-scroll': inlineScroll,
        'store-header-layout': containerStyle?.layout === 'storeHeader',
        'store-header-row-layout': containerStyle?.layout === 'storeHeaderRow',
        'product-card-layout': productCard,
        'product-gallery-layout': productCard && gallery,
        'catalog-editorial': editorial,
        'catalog-standard': catalog && !editorial,
        'testimonial-list':
          horizontal &&
          nodes.every((node) => node.type === 'quote' && node.props.quoteStyle === 'testimonial'),
        'mx-auto max-w-280': editorial,
        relative: previewCarousel,
        'carousel-strip grid-flow-col': carouselTrack,
        'grid-cols-2 min-[641px]:grid-cols-3': dense,
        'min-[1024px]:grid-cols-4': dense && products.length !== 3,
        'min-[641px]:grid-cols-2 min-[1024px]:grid-cols-3': catalog && !dense,
      }"
      :aria-label="listLabel"
      v-on="carouselEvents"
    >
      <li
        v-if="!preview && nodes.length === 0"
        class="empty-canvas rounded-lg text-center text-[0.875rem] text-muted"
        :class="[
          parentId === undefined ? 'py-12' : 'py-3',
          { 'col-span-full': catalog || split },
          { 'outline outline-dashed outline-edge': parentId !== undefined },
          { 'bg-control ring-1 ring-accent': dropIndex === 0 },
        ]"
      >
        {{ emptyMessage }}
      </li>
      <component
        :is="preview ? 'div' : 'li'"
        v-for="{ node, styles, index, inlineGridStyle: childGridStyle } in styledNodes"
        v-show="showListingNode(node) && showDashboardSection(node)"
        :key="node.id"
        v-skeleton-loading="
          Boolean(preview && showLoading && node.type === 'container' && node.props.skeleton)
        "
        :data-node-id="preview ? undefined : node.id"
        :data-preview-layer="pickingLayer ? node.id : undefined"
        :tabindex="pickingLayer ? 0 : undefined"
        :data-reusable-instance="node.reusableComponentId ? '' : undefined"
        :inert="isInactiveSlide(index) || undefined"
        :style="styles.box"
        :data-component="node.type"
        :data-skeleton="
          preview && node.type === 'container' && node.props.skeleton ? '' : undefined
        "
        :data-skeleton-part="preview ? node.type : undefined"
        :data-layout="node.type === 'container' ? node.props.layout : undefined"
        :class="[
          itemLayoutClasses(node),
          preview
            ? ['min-w-0', { 'carousel-card': carousel && node.type === 'container' }]
            : itemEditorClasses(node, index),
        ]"
        @click="selectNode($event, node.id)"
      >
        <CanvasLayerToolbar
          v-if="!preview"
          :node="node"
          :index="index"
          :node-count="nodes.length"
          :selected-id="selectedId"
          :parent-id="parentId"
          :structure-locked="structureLocked"
          :fixed-root="fixedRoot"
          @select="emit('select', $event)"
          @move="forwardMove"
        />
        <div
          class="block-preview wrap-anywhere"
          :class="{
            'pointer-events-none': !preview && node.type !== 'container',
            'layer-motion': preview,
            'h-full':
              matchRowHeights || (node.type === 'quote' && node.props.quoteStyle === 'testimonial'),
          }"
          :style="styles.surface"
        >
          <component
            :is="componentRegistry[node.type].component"
            v-bind="componentProps(node)"
            :style="[styles.component, styles.custom]"
            :class="{
              'carousel-card-content': carousel && node.type === 'container',
              'h-full': matchRowHeights,
            }"
          >
            <BuilderCanvasList
              v-if="node.type === 'container'"
              :key="node.props.layout"
              :show-loading="showLoading && !node.props.skeleton"
              :nodes="node.children"
              :viewport-width="viewportWidth"
              :preview="preview"
              :picking-layer="pickingLayer"
              :parent-id="node.id"
              :structure-locked="structureLocked || Boolean(node.reusableComponentId)"
              :container-style="node.props"
              :inline-grid-style="childGridStyle"
              :selected-id="selectedId"
              :dragged-id="draggedId"
              :drop-target="dropTarget"
              @select="emit('select', $event)"
              @move="forwardMove"
            />
          </component>
        </div>
      </component>
    </component>
  </div>
  <CarouselNavigation
    v-if="carousel && carouselPages > 1 && !swipeNavigation"
    v-model="carouselPage"
    v-model:paused="autoplayPaused"
    :autoplay="autoplay"
    :label="carouselLabel"
    :pages="carouselPages"
    :track-id="carouselId"
    :editing="editingCarousel"
    :visible-slides="slidesPerView"
    :slide-count="nodes.length"
    :shared="slidesPerView > 1 || editingTrack"
    :bounded="carouselTrack"
    @interact="pauseAutoplay"
  />
  <span
    v-else-if="swipeNavigation && carouselPages > 1"
    class="sr-only"
    role="status"
    aria-live="polite"
    data-carousel-count
  >
    <template v-if="slidesPerView > 1">
      Slides {{ carouselPage + 1 }}–{{ carouselPage + slidesPerView }} of {{ nodes.length }}
    </template>
    <template v-else>Slide {{ carouselPage + 1 }} of {{ nodes.length }}</template>
  </span>
</template>
