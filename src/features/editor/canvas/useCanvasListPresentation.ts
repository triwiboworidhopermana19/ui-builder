import { computed, type ComputedRef } from 'vue'
import { mobileStackMaxWidth, type ContainerProps } from '@ui-builder/project-preset/containerStyle'
import {
  getLayerAppearance,
  layerRenderStyles,
  pageRowsWithFooter,
} from '@ui-builder/core/layerStyle'
import { dashboardSidebarFontSize } from '@ui-builder/dashboard/dashboardLayers'
import type { DropTarget, LayoutNode } from '@ui-builder/core/layout'
import { isProductCard } from '@ui-builder/commerce/marketplaceLayers'
import type { CanvasDropFlow } from './canvas-drop-index'

interface CanvasListPresentationProps {
  nodes: LayoutNode[]
  viewportWidth: number
  preview?: boolean
  pageRoot?: boolean
  parentId?: string
  containerStyle?: ContainerProps
  inlineGridStyle?: Record<string, string>
  selectedId?: string
  draggedId?: string
  dropTarget?: DropTarget
}

interface CanvasListPresentationOptions {
  catalog: ComputedRef<boolean>
  dense: ComputedRef<boolean | undefined>
  productCard: ComputedRef<boolean>
  visibleCatalogNodes: ComputedRef<LayoutNode[]>
  carousel: ComputedRef<boolean>
  carouselSlides: ComputedRef<LayoutNode[]>
  carouselStyle: ComputedRef<Record<string, string | undefined> | undefined>
  singleSlideIndex: ComputedRef<number | undefined>
  editingTrack: ComputedRef<boolean>
}

const explicitGridDisplay = /^(?:(?:block|inline)\s+|inline-)?grid(?:\s*!important)?$/i

const gridLayoutProperties = new Set([
  'grid',
  'grid-template',
  'grid-template-columns',
  'grid-template-rows',
  'grid-template-areas',
  'grid-auto-columns',
  'grid-auto-rows',
  'grid-auto-flow',
  'gap',
  'row-gap',
  'column-gap',
  'grid-gap',
  'grid-row-gap',
  'grid-column-gap',
  'align-items',
  'justify-items',
  'place-items',
  'align-content',
  'justify-content',
  'place-content',
])

function splitInlineGridStyles(node: LayoutNode, custom?: Record<string, string>) {
  if (node.type !== 'container' || node.props.layout !== 'inline' || !custom) {
    return
  }

  if (!explicitGridDisplay.test(custom.display ?? '')) {
    return
  }

  // The canvas list owns the layer boxes and drop targets. Keep the outer nav's box
  // styling intact and apply its track layout directly to that list.
  const surface: Record<string, string> = { padding: `${node.props.padding ?? 0}px` }
  const inlineGrid: Record<string, string> = { display: 'grid', padding: '0' }

  for (const [property, value] of Object.entries(custom)) {
    const target = gridLayoutProperties.has(property) ? inlineGrid : surface
    target[property] = value
  }

  return { surface, inlineGrid }
}

export function useCanvasListPresentation(
  props: Readonly<CanvasListPresentationProps>,
  options: CanvasListPresentationOptions,
) {
  const dropIndex = computed(() =>
    props.dropTarget?.parentId === props.parentId ? props.dropTarget?.index : undefined,
  )

  const horizontal = computed(
    () =>
      props.containerStyle?.layout === 'row' &&
      (!props.containerStyle.stackOnMobile || props.viewportWidth > mobileStackMaxWidth),
  )

  const inlineScroll = computed(() => {
    const style = props.containerStyle

    return (
      style?.layout === 'inline' &&
      (style.inlineOverflow === 'scroll' ||
        (style.inlineOverflow === 'mobile' && props.viewportWidth <= mobileStackMaxWidth))
    )
  })

  const matchRowHeights = computed(() => horizontal.value && props.containerStyle?.matchRowHeights)
  const dashboardGrid = computed(() => props.containerStyle?.layout === 'dashboard')
  const dashboardCards = computed(() => props.containerStyle?.layout === 'dashboardCards')

  const dashboardSidebarId = computed(() =>
    dashboardGrid.value
      ? props.nodes.find(
          (node) =>
            node.type === 'dashboardSidebar' ||
            (node.type === 'container' && node.props.layout === 'sidebar'),
        )?.id
      : undefined,
  )

  const sidebarTitleId = computed(() =>
    props.containerStyle?.layout === 'sidebar'
      ? props.nodes.find((node) => node.type === 'heading')?.id
      : undefined,
  )

  const split = computed(() => props.containerStyle?.layout === 'split')
  const insights = computed(() => props.containerStyle?.layout === 'dashboardInsights')

  const multiColumnGrid = computed(
    () =>
      ((split.value || insights.value) && props.viewportWidth >= 900) ||
      (dashboardCards.value && props.viewportWidth >= 640) ||
      (dashboardGrid.value && props.viewportWidth >= 768) ||
      (options.catalog.value && (options.dense.value || props.viewportWidth > mobileStackMaxWidth)),
  )

  const canvasDropFlow = computed<CanvasDropFlow>(() => {
    if (props.inlineGridStyle || multiColumnGrid.value) {
      return 'grid'
    }

    const horizontalDrop =
      horizontal.value || options.editingTrack.value || props.containerStyle?.layout === 'inline'

    return horizontalDrop ? 'horizontal' : 'vertical'
  })

  const sideMarker = computed(
    () => horizontal.value || multiColumnGrid.value || props.containerStyle?.layout === 'inline',
  )

  const gallery = computed(() => props.containerStyle?.productPresentation === 'gallery')

  const displayedNodes = computed(() =>
    options.carousel.value ? options.carouselSlides.value : options.visibleCatalogNodes.value,
  )

  const pageFooter = computed(() => {
    const lastNode = props.nodes.at(-1)

    return props.pageRoot && lastNode?.type === 'container' && lastNode.props.landmark === 'footer'
  })

  const listStyle = computed(() => {
    if (pageFooter.value) {
      return { gridTemplateRows: pageRowsWithFooter(displayedNodes.value.length) }
    }

    const style = props.containerStyle

    if (!style) {
      return
    }

    return {
      gap: `${style.gap}px`,
      ...(options.productCard.value && {
        rowGap: `var(--layer-row-gap, var(--product-card-row-gap, ${style.gap}px))`,
      }),
      padding:
        style.layout === 'sidebar'
          ? `var(--dashboard-sidebar-padding, ${style.padding}px)`
          : `${style.padding}px`,
      '--product-card-padding': options.productCard.value ? `${style.padding}px` : undefined,
      '--catalog-columns': options.catalog.value ? style.catalogColumns : undefined,
      ...options.carouselStyle.value,
      ...props.inlineGridStyle,
    }
  })

  const isSidebar = computed(() => props.containerStyle?.layout === 'sidebar')

  const styledNodes = computed(() =>
    displayedNodes.value.map((node, visibleIndex) => {
      const appearance = getLayerAppearance(node.style, props.viewportWidth)

      const fontSize = isSidebar.value
        ? dashboardSidebarFontSize(node.type, appearance.fontSize)
        : appearance.fontSize

      const styles = layerRenderStyles(
        { ...appearance, fontSize },
        Boolean(props.preview),
        node.type === 'dashboardDateFilter',
      )
      const authoredGrid = splitInlineGridStyles(node, styles.custom)

      return {
        node,
        index: options.singleSlideIndex.value ?? visibleIndex,
        styles: authoredGrid ? { ...styles, custom: authoredGrid.surface } : styles,
        inlineGridStyle: authoredGrid?.inlineGrid,
      }
    }),
  )

  function isChartPanel(node: LayoutNode) {
    return (
      (node.type === 'container' && node.props.layout === 'chartPanel') ||
      (node.type === 'chart' && !node.props.bareData)
    )
  }

  function isFeaturedDashboardCard(node: LayoutNode) {
    if (node.type === 'dashboardSummary') {
      return true
    }
    if (node.type === 'chart') {
      return node.props.dashboardChart === 'trend'
    }
    if (node.type !== 'container') {
      return false
    }

    return (
      node.props.containerSurface === 'highlight' ||
      (node.props.layout === 'chartPanel' &&
        node.children.some(
          (child) => child.type === 'chart' && child.props.dashboardChart === 'trend',
        ))
    )
  }

  function hasAfterMarker(index: number) {
    return (
      dropIndex.value === index + 1 &&
      (options.singleSlideIndex.value !== undefined || index === props.nodes.length - 1)
    )
  }

  function itemLayoutClasses(node: LayoutNode) {
    return {
      'catalog-full-row': options.catalog.value && !isProductCard(node),
      'dashboard-sidebar-cell': node.id === dashboardSidebarId.value,
      'dashboard-sidebar-title': node.id === sidebarTitleId.value,
      'dashboard-sidebar-group': isSidebar.value && node.type === 'text',
      'dashboard-chart-cell': isChartPanel(node),
      'dashboard-featured-card': dashboardCards.value && isFeaturedDashboardCard(node),
    }
  }

  function itemEditorClasses(node: LayoutNode, index: number) {
    const side = sideMarker.value
    const markBefore = dropIndex.value === index
    const markAfter = hasAfterMarker(index)
    const showMarker = markBefore || markAfter

    return {
      'canvas-item relative min-w-0 rounded-lg': true,
      'carousel-card': options.carousel.value && node.type === 'container',
      'ring-1 ring-accent': node.id === props.selectedId,
      'opacity-55': node.id === props.draggedId,
      'before:-top-[0.4rem]': !side && markBefore,
      'before:-bottom-[0.4rem]': !side && markAfter,
      'before:left-0': side && markBefore,
      'before:right-0': side && markAfter,
      'before:pointer-events-none before:absolute before:z-1 before:rounded-[3px] before:bg-accent':
        showMarker,
      'before:inset-y-0 before:w-[3px]': side && showMarker,
      'before:inset-x-0 before:h-[3px]': !side && showMarker,
    }
  }

  return {
    canvasDropFlow,
    dashboardCards,
    dashboardGrid,
    insights,
    dropIndex,
    gallery,
    horizontal,
    inlineScroll,
    itemEditorClasses,
    itemLayoutClasses,
    listStyle,
    matchRowHeights,
    pageFooter,
    split,
    styledNodes,
  }
}
