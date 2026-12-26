<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch, watchEffect } from 'vue'
import { pasarSelaStyles } from '@ui-builder/commerce-ui/pasar-sela'
import { catalogProductFromCard } from '@ui-builder/commerce/catalogProducts'
import { componentRegistry } from './component-registry'
import { extensionWebRenderers } from './builder-extensions'
import type { LayerStyleScope } from '@ui-builder/core/layerStyle'
import { blockTemplates, type LibraryItem } from '@ui-builder/project-preset/library'
import { findLayoutNode, reusableInstanceRoot, type DropTarget } from '@ui-builder/core/layout'
import { isProductCard } from '@ui-builder/commerce/marketplaceLayers'
import type { BuilderProject } from '@ui-builder/project-preset'
import { useStoredPreference } from '@ui-builder/vue-runtime/preferences'
import { provideSidebarPreferences } from '@ui-builder/dashboard-ui/dashboard-scope'
import { createBrowserExportAdapters, type EditorExportAdapter } from './export/export-adapters'
import type { ProjectCheck } from './export/project-checks'
import { useBuilderEditor } from './useBuilderEditor'
import { editorPanelTabs, type EditorPanel, type EditorPanels } from './editor-panels'
import {
  highlightGuideControl,
  type EditorGuideState,
  type EditorGuideTarget,
  type LayerGuideTarget,
  type LibraryGuideItem,
} from './editor-guide'
import { provideCommercePreview } from './preview/provide-commerce-preview'
import { useBuilderPreview } from './preview/useBuilderPreview'
import { useBuilderShortcuts } from './useBuilderShortcuts'
import { useCanvasStorage } from './pages/useCanvasStorage'
import { useProjectImport } from './pages/useProjectImport'
import {
  createProjectTemplate,
  projectTemplates,
  type EditorLibraryView,
  type ProjectTemplateId,
} from './templates/project-templates'
import BuilderCanvas from './canvas/BuilderCanvas.vue'
import BuilderDockSwitcher from './BuilderDockSwitcher.vue'
import BuilderLayers from './layers/BuilderLayers.vue'
import BuilderLibrary from './library/BuilderLibrary.vue'
import BuilderPagePicker from './pages/BuilderPagePicker.vue'
import BuilderPreview from './preview/BuilderPreview.vue'
import WebsitePreview from './preview/WebsitePreview.vue'
import type { WebsitePresentation } from './preview/website-presentation'
import CardEditScopeDialog from './preview/CardEditScopeDialog.vue'
import BuilderProducts from './catalog/BuilderProducts.vue'
import BuilderProperties from './inspector/BuilderProperties.vue'
import BuilderReusableDialog from './library/BuilderReusableDialog.vue'
import BuilderReusePanel from './library/BuilderReusePanel.vue'
import ComponentUsage from './library/ComponentUsage.vue'
import { collectProjectUsage, type PageUsage } from './library/project-usage'
import BuilderToolbar from './BuilderToolbar.vue'
import RecordEditorDialog from './records/RecordEditorDialog.vue'
import { viewportDevices, type ViewportDevice } from './canvas/viewport-devices'
import { layerTitle } from './layers/layer-labels'
import '../../style.css'
import '@ui-builder/vue-runtime/workspace-icon.css'
import './editor.css'

const props = defineProps<{
  initialProject?: BuilderProject
  initialPageId?: string
  initialViewport?: ViewportDevice
  storageScope?: string
  temporaryCanvas?: boolean
  previewStyles?: string
  websitePresentation?: WebsitePresentation
  exportAdapters?: readonly EditorExportAdapter[]
  panels?: EditorPanels
  guideTarget?: EditorGuideTarget
  reportGuideState?: (state: EditorGuideState) => void
}>()

provideCommercePreview()
provideSidebarPreferences(props.storageScope)

const {
  project,
  layout,
  mainEdit,
  selectedId,
  selectedNode,
  selectedSharedSection,
  catalog,
  reusable,
  pages,
  canvasMessage,
  canUndo,
  canRedo,
  canChangeSelectedStructure,
  applyHistory,
  selectNode,
  selectPage,
  replaceLayout,
  endTextEdit,
  insertLibraryItem,
  renameSelectedLayer,
  moveComponent,
  deleteSelectedComponent,
  duplicateSelectedComponent,
  updateInteraction,
  repairPageDestination,
  updateSelectedField,
  updateSelectedFields,
  updateContainerStyle,
  updateLayerStyle,
} = useBuilderEditor(props.initialProject, props.initialPageId)

const selectedSectionId = computed(() => {
  const id = selectedId.value

  return id
    ? layout.value.nodes.find((node) => node.type === 'container' && findLayoutNode([node], id))?.id
    : undefined
})

const guidedLibraryItem = computed(() =>
  props.guideTarget?.kind === 'library' && props.panels?.library !== false
    ? { ...props.guideTarget.item }
    : undefined,
)
const workspace = useTemplateRef('workspace')
const requestedPanel = ref<EditorPanel>(
  guidedLibraryItem.value || layout.value.nodes.length === 0 ? 'library' : 'layers',
)
const mobileWorkspacePanels = [
  { id: 'canvas', label: 'Canvas' },
  { id: 'project', label: 'Project' },
  { id: 'properties', label: 'Properties' },
] as const
type MobileWorkspacePanel = (typeof mobileWorkspacePanels)[number]['id']
const mobilePanel = ref<MobileWorkspacePanel>(
  requestedPanel.value === 'library' ? 'project' : 'canvas',
)
const visibleDockPanels = computed(() => editorPanelTabs(props.panels, Boolean(mainEdit.value)))
const dockPanel = computed({
  get() {
    if (visibleDockPanels.value.some(({ id }) => id === requestedPanel.value)) {
      return requestedPanel.value
    }

    return 'layers' as const
  },
  set(panel: EditorPanel) {
    requestedPanel.value = panel
  },
})

function selectWorkspacePage(id: string) {
  selectPage(id)
  dockPanel.value = layout.value.nodes.length ? 'layers' : 'library'
  mobilePanel.value = layout.value.nodes.length ? 'canvas' : 'project'
}

const themeStyles = computed(() => (project.value.theme === 'pasar-sela' ? pasarSelaStyles : ''))
const renderedCanvas = computed(() => {
  if (mainEdit.value || !props.websitePresentation?.matchesCanvas?.(layout.value.nodes)) {
    return undefined
  }

  return { project: project.value, pageId: layout.value.id, styles: themeStyles.value }
})

const extensionStyles = Object.values(extensionWebRenderers)
  .map(({ styles }) => styles ?? '')
  .join('\n')
const stylesheet = computed(() =>
  [extensionStyles, props.previewStyles, themeStyles.value].filter(Boolean).join('\n'),
)

const adapters = computed(
  () => props.exportAdapters ?? createBrowserExportAdapters(themeStyles.value),
)

const showLoading = ref(false)
const websitePreview = ref(false)
const websitePreviewPageId = ref<string>()

watchEffect(() => {
  props.reportGuideState?.({
    project: project.value,
    pageId: layout.value.id,
    selectedNode: selectedNode.value,
    previewPageId: websitePreviewPageId.value,
  })
})

const { renderLayout, renderPages } = catalog
const storageMessage = props.temporaryCanvas
  ? undefined
  : useCanvasStorage(project, selectWorkspacePage, props.storageScope)
const previewViewport = useTemplateRef('previewViewport')
const cardEditDialog = useTemplateRef('cardEditDialog')
const toolbar = useTemplateRef('toolbar')

const {
  isPreview,
  activeProduct,
  activeCatalogProduct,
  productUnavailable,
  checkoutEnabled,
  closeProduct,
  closePreview,
  pausePreview,
  togglePreview,
  resetStorefront,
} = useBuilderPreview({
  project,
  layout,
  renderLayout,
  renderPages,
  selectPage,
  focusPage: (focusCatalog) => previewViewport.value?.focusPage(focusCatalog),
  focusPreviewButton: () => toolbar.value?.focusPreviewButton(),
})

const previewActive = computed(() => isPreview.value || websitePreview.value)
const pickingPreviewLayer = ref(false)

const handleEditorShortcut = useBuilderShortcuts(previewActive, {
  closePreview: () => {
    if (websitePreview.value) {
      toggleWorkspacePreview()

      return
    }

    if (pickingPreviewLayer.value) {
      pickingPreviewLayer.value = false
      toolbar.value?.focusEditElementButton()
    } else {
      closePreview()
    }
  },
  applyHistory,
})

function loadProject(document: BuilderProject) {
  previewReturn.value = undefined
  libraryParentId.value = undefined
  resetStorefront()
  replaceLayout(document)
  dockPanel.value = layout.value.nodes.length ? 'layers' : 'library'
  mobilePanel.value = layout.value.nodes.length ? 'canvas' : 'project'
}

const { importCanvas, importMessage, importing } = useProjectImport(
  loadProject,
  () => project.value,
)

const canvas = useTemplateRef('canvas')
const canvasZoom = ref<number>()
const canvasPan = ref({ x: 0, y: 0 })

const temporaryViewport = shallowRef(props.initialViewport)
const viewportPreference = temporaryViewport.value
  ? undefined
  : useStoredPreference(
      props.storageScope ? `ui-builder:viewport:${props.storageScope}` : 'ui-builder:viewport',
    )

const viewportDevice = computed<ViewportDevice>({
  get: () =>
    temporaryViewport.value ??
    viewportDevices.find(({ label }) => label === viewportPreference?.value) ??
    viewportDevices[0],
  set: (device) => {
    if (viewportPreference) {
      viewportPreference.value = device.label
    } else {
      temporaryViewport.value = device
    }
  },
})

type PreviewReturn = ReturnType<typeof pauseForLayerEdit>
const previewReturn = shallowRef<PreviewReturn>()
let pendingPreviewRestore: PreviewReturn | undefined

watch([isPreview, () => layout.value.id], ([active, pageId]) => {
  if (!active) {
    pendingPreviewRestore = undefined
  }
  if (active || (!mainEdit.value && previewReturn.value?.pageId !== pageId)) {
    previewReturn.value = undefined
  }
})
const canPickPreviewLayer = computed(
  () =>
    isPreview.value &&
    viewportDevice.value.label === 'Mobile' &&
    !activeProduct.value &&
    !productUnavailable.value &&
    renderLayout.value.nodes.length > 0,
)

watch([canPickPreviewLayer, () => layout.value.id], () => {
  pickingPreviewLayer.value = false
  cardEditDialog.value?.close()
})

const draggedLibraryItem = ref<LibraryItem>()
const libraryView = ref<EditorLibraryView>(
  guidedLibraryItem.value?.kind === 'component' ? 'components' : 'blocks',
)
const librarySearch = ref(libraryItemLabel(guidedLibraryItem.value))
const templateDialog = useTemplateRef('templateDialog')
const pendingTemplate = shallowRef<(typeof projectTemplates)[number]>()
const applyingTemplate = ref(false)
const libraryParentId = ref<string>()
const libraryParent = computed(() => {
  const id = libraryParentId.value
  const node = id ? findLayoutNode(layout.value.nodes, id)?.node : undefined

  return node?.type === 'container' && !reusableInstanceRoot(layout.value.nodes, node.id)
    ? node
    : undefined
})
const canAddInside = computed(
  () =>
    props.panels?.library !== false &&
    selectedNode.value?.type === 'container' &&
    !reusableInstanceRoot(layout.value.nodes, selectedNode.value.id),
)
const layerExpansion = ref(new Map<string, boolean>())
const layerSearch = ref('')

watch([() => layout.value.id, mainEdit], () => {
  libraryParentId.value = undefined
  if (mainEdit.value && libraryView.value === 'templates') {
    libraryView.value = 'blocks'
  }
})
watch(libraryParent, (parent) => {
  if (!parent) {
    libraryParentId.value = undefined
  }
})

function libraryItemLabel(item?: LibraryGuideItem) {
  if (!item) {
    return ''
  }

  if (item.kind === 'block') {
    return blockTemplates[item.key].label
  }

  return componentRegistry[item.key]?.label ?? ''
}

const sharedSectionIds = computed(
  () =>
    new Set(
      project.value.sharedSections
        .filter((node) => layout.value.nodes.includes(node))
        .map((node) => node.id),
    ),
)

const projectUsage = computed(() => collectProjectUsage(project.value))

watch(
  () => layout.value.id,
  () => {
    layerSearch.value = ''
    canvasPan.value = { x: 0, y: 0 }
  },
)

const inspectorView = ref<'auto' | 'content' | 'design' | 'actions'>('auto')
const properties = useTemplateRef('properties')
const styleScope = ref<LayerStyleScope>('base')
const reusableDialog = useTemplateRef('reusableDialog')
const mainComponentHeading = useTemplateRef('mainComponentHeading')
let previousPanels:
  | { dock: typeof dockPanel.value; library: EditorLibraryView; mobile: MobileWorkspacePanel }
  | undefined

const selectedInstance = computed(() => {
  const instance = reusable.selectedReusable.value

  if (!instance) {
    return
  }

  return {
    name: instance.component.name,
    modified: instance.modified,
    hasOverrides: instance.hasOverrides,
    isCopyRoot: instance.root.id === selectedId.value,
    isProductCard: isProductCard(instance.root),
    usedOn: projectUsage.value.components.get(instance.component.id) ?? [],
  }
})

const productPanel = useTemplateRef('productPanel')

function openReusableDialog() {
  const node = selectedNode.value

  if (!node || !reusable.canSaveReusable.value) {
    return
  }

  reusableDialog.value?.open(node.name || componentRegistry[node.type].label)
}

function selectWorkspaceLayer(id?: string) {
  selectNode(id)

  if (id) {
    dockPanel.value = 'layers'
  }
}

function inspectLayer(id?: string) {
  selectWorkspaceLayer(id)

  if (id) {
    mobilePanel.value = 'properties'
  }
}

function findGuideControl(control: string) {
  const key = CSS.escape(control)

  return workspace.value?.querySelector<HTMLElement>(`[data-guide-control="${key}"], #${key}`)
}

async function focusWorkspaceGuideControl(control: string) {
  if (control === 'desktop-viewport' || control === 'mobile-viewport') {
    mobilePanel.value = 'canvas'
  } else if (control === 'page-select' || control === 'add-page') {
    mobilePanel.value = 'project'
  } else if (control === 'show-loading-states' && !isPreview.value) {
    toggleWorkspacePreview()
  }

  await nextTick()
  const element = findGuideControl(control)
  const compactViewport =
    control === 'desktop-viewport' ? findGuideControl('mobile-viewport') : null
  highlightGuideControl(element ?? compactViewport)
}

async function focusLayerGuide(target: LayerGuideTarget) {
  const layerId = target.kind === 'layer' ? target.layerId : selectedId.value

  if (!layerId) {
    return
  }

  if (target.kind === 'layer') {
    if (!findLayoutNode(layout.value.nodes, layerId)) {
      const page = project.value.pages.find(({ nodes }) => findLayoutNode(nodes, layerId))

      if (!page) {
        return
      }

      selectWorkspacePage(page.id)
    }

    selectWorkspaceLayer(layerId)
  }

  mobilePanel.value =
    target.kind === 'selected-layer' || target.tab || target.control ? 'properties' : 'project'
  inspectorView.value = target.tab ?? 'auto'
  await nextTick()

  const row = workspace.value?.querySelector<HTMLButtonElement>(
    `[data-layer-row="${CSS.escape(layerId)}"] > button[aria-pressed]`,
  )
  const control = target.control ? findGuideControl(target.control) : undefined
  highlightGuideControl(control ?? row)
}

async function focusGuideTarget(target: Exclude<EditorGuideTarget, { kind: 'library' }>) {
  if (target.kind === 'project-checks') {
    await toolbar.value?.openProjectChecks()

    return
  }

  if (target.kind === 'export-control') {
    await toolbar.value?.focusExportControl(target.control)

    return
  }

  if (target.kind === 'reuse') {
    dockPanel.value = 'reuse'
    mobilePanel.value = 'project'
    await nextTick()
    highlightGuideControl(findGuideControl(target.control))

    return
  }

  if (target.kind === 'control') {
    await focusWorkspaceGuideControl(target.control)

    return
  }

  await focusLayerGuide(target)
}

watch(
  () => props.guideTarget,
  async (target) => {
    if (!target) {
      return
    }

    if (websitePreview.value) {
      toggleWorkspacePreview()
    } else if (
      isPreview.value &&
      !(target.kind === 'control' && target.control === 'show-loading-states')
    ) {
      closePreview()
    }

    if (target.kind === 'library') {
      if (guidedLibraryItem.value) {
        libraryParentId.value = undefined
        dockPanel.value = 'library'
        mobilePanel.value = 'project'
        libraryView.value = target.item.kind === 'block' ? 'blocks' : 'components'
        librarySearch.value = libraryItemLabel(target.item)
      }

      return
    }

    await nextTick()
    await focusGuideTarget(target)
  },
  { immediate: true },
)

async function locateProjectCheck(issue: ProjectCheck) {
  selectWorkspacePage(issue.pageId)
  inspectLayer(issue.layerId)
  layerSearch.value = ''
  inspectorView.value = issue.kind === 'navigation' ? 'actions' : 'content'
  await nextTick()

  if (issue.layerId) {
    properties.value?.focusHeading()
  } else {
    canvas.value?.focusSelection()
  }
}

function selectComponentCopy() {
  const copy = reusable.selectedReusable.value?.root

  if (copy) {
    inspectLayer(copy.id)
  }
}

function changeStyleScope(scope: LayerStyleScope) {
  styleScope.value = scope
  const [desktop, , mobile] = viewportDevices

  if (scope === 'mobile') {
    viewportDevice.value = mobile
  }
  if (scope === 'wide' && viewportDevice.value.label === 'Mobile') {
    viewportDevice.value = desktop
  }
}

function beginMainComponent(id?: string) {
  const currentPanels = {
    dock: dockPanel.value,
    library: libraryView.value,
    mobile: mobilePanel.value,
  }

  if (importing.value || !reusable.editMainComponent(id)) {
    return
  }

  previousPanels = currentPanels
  dockPanel.value = 'layers'
  mobilePanel.value = 'project'
  layerExpansion.value = new Map(layerExpansion.value).set(layout.value.nodes[0].id, true)
  void nextTick(() => mainComponentHeading.value?.focus())
}

function pauseForLayerEdit() {
  const scroll = previewViewport.value?.readScrollPosition()
  const pageId = layout.value.id

  return { pageId, scroll, device: viewportDevice.value, ...pausePreview() }
}

function pickPreviewLayer(id: string) {
  if (!pickingPreviewLayer.value || !findLayoutNode(layout.value.nodes, id)) {
    return
  }

  const instance = reusable.reusableForLayer(id)
  if (instance?.root.type === 'container' && instance.root.props.layout === 'product') {
    const { root, component } = instance
    const product = project.value.products.find(({ id }) => id === root.props.catalogProductId)
    cardEditDialog.value?.open({
      layerId: id,
      name: product?.name ?? layerTitle(root),
      componentName: component.name,
      linkedCount: reusable.countLinkedCopies(component.id),
      usedOn: projectUsage.value.components.get(component.id) ?? [],
    })

    return
  }

  editPreviewLayer(id, Boolean(instance))
}

function editPreviewLayer(id: string, editLinked: boolean) {
  if (!pickingPreviewLayer.value || !findLayoutNode(layout.value.nodes, id)) {
    return
  }

  pickingPreviewLayer.value = false
  inspectLayer(id)
  previewReturn.value = pauseForLayerEdit()
  layerSearch.value = ''
  inspectorView.value = 'design'
  changeStyleScope('mobile')

  if (editLinked) {
    beginMainComponent()
  } else {
    void nextTick(() => properties.value?.focusDesign())
  }
}

function finishMainComponent(apply: boolean, returnToPreview = false) {
  const closed = apply ? reusable.saveMainComponent() : reusable.closeMainComponent()

  if (!closed || !previousPanels) {
    return
  }

  dockPanel.value = previousPanels.dock
  libraryView.value = previousPanels.library
  mobilePanel.value = previousPanels.mobile
  previousPanels = undefined

  if (returnToPreview && resumePreview()) {
    return
  }

  previewReturn.value = undefined
  void nextTick(() => canvas.value?.focusSelection())
}

async function openUsagePage(page: PageUsage, fromReuse = false) {
  if (mainEdit.value) {
    const changed = reusable.hasMainComponentChanges()

    if (changed && !window.confirm(`Apply main component changes and open ${page.name}?`)) {
      return
    }

    finishMainComponent(changed)

    if (mainEdit.value) {
      return
    }
  }

  if (fromReuse) {
    selectPage(page.id)

    return
  }

  if (isPreview.value) {
    pickingPreviewLayer.value = false
    togglePreview()
  }

  selectWorkspacePage(page.id)
  await nextTick()
  canvas.value?.focusSelection()
}

function resumePreview() {
  const origin = previewReturn.value

  if (!origin || origin.pageId !== layout.value.id) {
    return false
  }

  previewReturn.value = undefined
  pendingPreviewRestore = origin
  viewportDevice.value = origin.device
  origin.resume()

  return true
}

function toggleWorkspacePreview() {
  if (websitePreview.value) {
    websitePreview.value = false
    websitePreviewPageId.value = undefined
    void nextTick(() => toolbar.value?.focusWebsitePreviewButton())

    return
  }

  if (!isPreview.value && resumePreview()) {
    return
  }

  togglePreview()
}

async function restorePreviewPosition() {
  const origin = pendingPreviewRestore
  pendingPreviewRestore = undefined

  if (!origin || origin.pageId !== layout.value.id) {
    return
  }

  const preview = previewViewport.value
  origin.restoreCatalog()
  await nextTick()

  if (!preview || previewViewport.value !== preview) {
    return
  }

  preview.restoreScrollPosition(origin.scroll)
  toolbar.value?.focusEditElementButton()
}

function editSelectedCatalogProduct() {
  const card = catalog.selectedProductCard.value

  if (!card) {
    return
  }

  const product = catalog.selectedProduct.value
  productPanel.value?.open(
    product ?? catalogProductFromCard(card, crypto.randomUUID()),
    product ? undefined : card.id,
  )
}

function insertProductCard(id: string) {
  if (catalog.insertCatalogProduct(id)) {
    dockPanel.value = 'layers'
    mobilePanel.value = 'canvas'
  }
}

function selectSharedSection(id: string) {
  if (pages.addSharedSection(id)) {
    dockPanel.value = 'layers'
    mobilePanel.value = 'canvas'
  }
}

function openLibraryInside() {
  if (!canAddInside.value) {
    return
  }

  libraryParentId.value = selectedId.value
  dockPanel.value = 'library'
  mobilePanel.value = 'project'
  libraryView.value = 'components'
  librarySearch.value = ''
}

async function chooseProjectTemplate(id: ProjectTemplateId) {
  if (mainEdit.value || importing.value || applyingTemplate.value) {
    return
  }

  const template = projectTemplates.find((entry) => entry.id === id)
  const { pages, products, reusableComponents, sharedSections } = project.value
  const hasContent =
    pages.length > 1 ||
    pages.some(({ nodes, name, slug }) => nodes.length || name !== 'Home' || slug !== 'home') ||
    products.length > 0 ||
    reusableComponents.length > 0 ||
    sharedSections.length > 0

  pendingTemplate.value = template
  if (!hasContent) {
    await applyProjectTemplate()
    return
  }

  await nextTick()
  templateDialog.value?.open()
}

async function applyProjectTemplate() {
  const template = pendingTemplate.value
  if (!template || mainEdit.value || importing.value || applyingTemplate.value) {
    return
  }

  const previousProject = project.value
  applyingTemplate.value = true

  try {
    const nextProject = await createProjectTemplate(template.id)
    if (project.value !== previousProject || mainEdit.value || importing.value) {
      canvasMessage.value = 'The project changed. Choose the template again to replace it.'
      return
    }

    loadProject(nextProject)
    canvasMessage.value = `${template.label} template added.`
  } catch {
    canvasMessage.value = 'The template could not be opened.'
  } finally {
    applyingTemplate.value = false
    pendingTemplate.value = undefined
    templateDialog.value?.close()
  }
}

function insertFromProject(item: LibraryItem, target?: DropTarget) {
  if (insertLibraryItem(item, target)) {
    mobilePanel.value = 'canvas'
  }
}

function insertFromLibrary(item: LibraryItem) {
  const parent = libraryParent.value
  const target = parent ? { parentId: parent.id, index: parent.children.length } : undefined

  insertFromProject(item, target)
}

function startLibraryDrag(event: DragEvent, item: LibraryItem) {
  if (!event.dataTransfer) {
    return
  }

  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData('application/x-ui-builder-library-item', item.key)
  draggedLibraryItem.value = item
}

async function focusCanvasAfterEdit(action: () => true | undefined) {
  if (!action()) {
    return
  }

  mobilePanel.value = 'canvas'
  await nextTick()
  canvas.value?.focusSelection()
}

function deleteFromProperties() {
  return focusCanvasAfterEdit(deleteSelectedComponent)
}

function duplicateFromLayers() {
  return focusCanvasAfterEdit(duplicateSelectedComponent)
}

function updateDashboardData(id: string, source: string) {
  updateContainerStyle({ dashboardRows: source }, id)
}
</script>

<template>
  <main
    ref="workspace"
    class="workspace"
    :data-mobile-workspace="previewActive ? undefined : mobilePanel"
  >
    <BuilderToolbar
      ref="toolbar"
      v-model:device="viewportDevice"
      v-model:show-loading="showLoading"
      v-model:picking-preview-layer="pickingPreviewLayer"
      :project="project"
      :page-id="layout.id"
      :adapters="adapters"
      :importing="importing"
      :can-undo="canUndo"
      :can-redo="canRedo"
      :is-preview="previewActive"
      :website-preview="websitePreview"
      :shared-canvas="Boolean(renderedCanvas)"
      :can-pick-preview-layer="canPickPreviewLayer"
      :main-edit="Boolean(mainEdit)"
      :can-return-to-preview="Boolean(previewReturn)"
      :repair-page-destination="repairPageDestination"
      @history="applyHistory"
      @import="importCanvas"
      @toggle-preview="toggleWorkspacePreview"
      @preview-website="websitePreview = true"
      @finish-main-component="finishMainComponent"
      @apply-and-return="finishMainComponent(true, true)"
      @locate-project-check="locateProjectCheck"
    />

    <BuilderDockSwitcher
      v-if="!previewActive"
      v-model="mobilePanel"
      class="workspace-mobile-switch"
      :panels="mobileWorkspacePanels"
      label="Mobile workspace"
      scroll-label="workspace"
    />

    <p
      v-if="guideTarget?.instruction && !previewActive"
      class="m-0 border-b border-edge bg-control px-4 py-2 text-sm text-ink"
      role="note"
      aria-label="Editor guide"
    >
      {{ guideTarget.instruction }}
    </p>

    <p
      v-if="pickingPreviewLayer"
      class="m-0 border-b border-edge bg-control px-3 py-2 text-center text-sm text-muted"
      role="status"
    >
      Select an element in the preview to edit its mobile design.
    </p>

    <p v-if="!isPreview && storageMessage" class="workspace-alert" role="alert">
      {{ storageMessage }}
    </p>
    <p v-if="!isPreview && importMessage" class="workspace-alert" role="alert">
      {{ importMessage }}
    </p>

    <WebsitePreview
      v-if="websitePreview"
      :project="project"
      :page-id="layout.id"
      :width="viewportDevice.width"
      :height="viewportDevice.height"
      :styles="themeStyles"
      @close="toggleWorkspacePreview"
      @navigate="websitePreviewPageId = $event"
    />

    <BuilderPreview
      v-else-if="isPreview"
      ref="previewViewport"
      :page="renderLayout"
      :width="viewportDevice.width"
      :height="viewportDevice.height"
      :active-product="activeProduct"
      :catalog-product="activeCatalogProduct"
      :product-unavailable="productUnavailable"
      :checkout-enabled="checkoutEnabled"
      :show-loading="showLoading"
      :picking-layer="pickingPreviewLayer"
      :styles="stylesheet"
      @close-product="closeProduct"
      @pick-layer="pickPreviewLayer"
      @frame-keydown="handleEditorShortcut"
      @frame-ready="restorePreviewPosition"
    />

    <div v-else class="editor workspace-editor">
      <aside class="workspace-dock">
        <section
          v-if="mainEdit"
          class="grid gap-1.5 border-b border-edge bg-control p-3"
          aria-label="Main component"
        >
          <p class="m-0 text-xs font-semibold text-accent">Main component</p>
          <h2
            ref="mainComponentHeading"
            aria-describedby="main-component-scope"
            tabindex="-1"
            class="m-0 wrap-anywhere text-sm font-semibold"
          >
            {{ layout.name }}
          </h2>
          <p id="main-component-scope" class="m-0 text-xs leading-normal text-muted">
            Apply changes to update all linked copies.
          </p>
          <ComponentUsage
            :name="layout.name"
            :pages="projectUsage.components.get(mainEdit.componentId) ?? []"
            show-copies
            expanded
            @open-page="openUsagePage"
          />
        </section>
        <BuilderPagePicker
          v-else
          :pages="project.pages"
          :current="layout"
          :home="project.homePageId"
          :save="pages.savePage"
          :import-page="pages.importPage"
          @select="selectWorkspacePage"
        />
        <BuilderDockSwitcher
          v-model="dockPanel"
          :panels="visibleDockPanels"
          label="Workspace panels"
          scroll-label="panel"
        />
        <BuilderLibrary
          v-show="dockPanel === 'library'"
          v-model:view="libraryView"
          v-model:search="librarySearch"
          :highlighted-item="guidedLibraryItem"
          :parent-label="libraryParent && layerTitle(libraryParent)"
          :main-component="Boolean(mainEdit)"
          @insert="insertFromLibrary"
          @use-template="chooseProjectTemplate"
          @clear-target="libraryParentId = undefined"
          @drag-start="startLibraryDrag"
          @drag-end="draggedLibraryItem = undefined"
        />

        <BuilderLayers
          v-show="dockPanel === 'layers'"
          v-model:expansion="layerExpansion"
          v-model:search-query="layerSearch"
          :nodes="layout.nodes"
          :shared-section-ids="sharedSectionIds"
          :fixed-root="Boolean(mainEdit)"
          :selected-id="selectedId"
          @select="selectWorkspaceLayer"
          @move="moveComponent"
          @rename="renameSelectedLayer"
          @duplicate="duplicateFromLayers"
        />
        <BuilderReusePanel
          v-show="dockPanel === 'reuse'"
          :sections="project.sharedSections"
          :linked-section-ids="sharedSectionIds"
          :components="project.reusableComponents"
          :usage="projectUsage"
          @select-section="selectSharedSection"
          @insert="insertFromProject"
          @edit-main-component="beginMainComponent"
          @remove-component="reusable.removeComponent"
          @open-page="openUsagePage($event, true)"
          @drag-start="startLibraryDrag"
          @drag-end="draggedLibraryItem = undefined"
        />
      </aside>

      <BuilderProducts
        ref="productPanel"
        :products="project.products"
        :usage="catalog.productUsage.value"
        :save="catalog.saveCatalogProduct"
        :remove="catalog.removeCatalogProduct"
        @insert="insertProductCard"
      />

      <BuilderReusableDialog ref="reusableDialog" :save="reusable.saveReusableComponent" />

      <BuilderCanvas
        :key="layout.id"
        ref="canvas"
        v-model:zoom="canvasZoom"
        v-model:pan="canvasPan"
        :nodes="renderLayout.nodes"
        :width="viewportDevice.width"
        :height="viewportDevice.height"
        :styles="stylesheet"
        :website="renderedCanvas"
        :selected-id="selectedId"
        :canvas-message="canvasMessage"
        :dragged-library-item="draggedLibraryItem"
        :editing-main="Boolean(mainEdit)"
        @select="selectWorkspaceLayer"
        @navigate="selectWorkspacePage"
        @move="moveComponent"
        @insert="insertLibraryItem"
        @frame-keydown="handleEditorShortcut"
      />

      <BuilderProperties
        ref="properties"
        v-model:view="inspectorView"
        :style-scope="styleScope"
        :selected-node="selectedNode"
        :section-id="selectedSectionId"
        :shared-section="selectedSharedSection"
        :shared-usage="selectedSharedSection && projectUsage.sections.get(selectedSharedSection.id)"
        :can-share-section="pages.canShareSelection.value"
        :can-save-reusable="reusable.canSaveReusable.value"
        :can-delete="canChangeSelectedStructure"
        :can-add-inside="canAddInside"
        :editing-main="Boolean(mainEdit)"
        :reusable="selectedInstance"
        :product-card-id="catalog.selectedProductCard.value?.id"
        :catalog-product="catalog.selectedProduct.value"
        :catalog-products="project.products"
        :catalog-fields="catalog.selectedProductFields.value"
        :pages="renderPages"
        :page-name="layout.name"
        :nodes="layout.nodes"
        @delete="deleteFromProperties"
        @add-inside="openLibraryInside"
        @edit-catalog-product="editSelectedCatalogProduct"
        @link-catalog-product="catalog.changeCatalogProductLink"
        @manage-catalog="productPanel?.openCatalog()"
        @save-reusable="openReusableDialog"
        @reset-reusable="reusable.resetReusableLayer"
        @publish-reusable="reusable.publishReusableLayer"
        @detach-reusable="reusable.detachReusableComponent"
        @edit-main-component="beginMainComponent()"
        @select-component-copy="selectComponentCopy"
        @select-content="selectWorkspaceLayer"
        @open-page="openUsagePage"
        @update:style-scope="changeStyleScope"
        @share-section="pages.shareSelection"
        @detach-section="pages.detachSharedSection"
        @update-interaction="updateInteraction"
        @update-field="updateSelectedField"
        @update-fields="updateSelectedFields"
        @end-text-edit="endTextEdit"
        @update-container-style="updateContainerStyle"
        @update-dashboard-data="updateDashboardData"
        @update-layer-style="updateLayerStyle"
      />
    </div>
    <RecordEditorDialog
      ref="templateDialog"
      :title="`Use ${pendingTemplate?.label ?? ''} template?`"
      save-label="Use template"
      @save="applyProjectTemplate"
    >
      <p class="m-0 text-sm text-muted">
        This replaces the current project. You can restore your work with Undo.
      </p>
    </RecordEditorDialog>
    <CardEditScopeDialog
      ref="cardEditDialog"
      @choose="editPreviewLayer"
      @open-page="openUsagePage"
    />
  </main>
</template>
