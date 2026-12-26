<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import type { EditorField } from '../builder-extensions'
import { componentRegistry } from '../component-registry'
import type { ContainerStyle } from '@ui-builder/project-preset/containerStyle'
import type { LayerAppearance, LayerStyleScope } from '@ui-builder/core/layerStyle'
import { flattenLayoutNodes, type LayoutNode } from '@ui-builder/core/layout'
import type { BuilderPage, SharedSection } from '@ui-builder/project-preset'
import { layerTitle } from '../layers/layer-labels'
import ComponentGlyph from '../library/ComponentGlyph.vue'
import ComponentUsage from '../library/ComponentUsage.vue'
import type { PageUsage } from '../library/project-usage'
import BuilderInteractions from './BuilderInteractions.vue'
import ComponentProperties from './ComponentProperties.vue'
import ContainerProperties from './ContainerProperties.vue'
import ContainerSpacingFields from './ContainerSpacingFields.vue'
import LayerCustomCss from './LayerCustomCss.vue'
import LayerSpacingField from './LayerSpacingField.vue'
import LayerStyleInspector from './LayerStyleInspector.vue'
import PropertySelection from './PropertySelection.vue'
import RecordDetailsProperties from './RecordDetailsProperties.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  selectedNode?: LayoutNode
  sectionId?: string
  nodes: LayoutNode[]
  pages: BuilderPage[]
  pageName: string
  sharedSection?: SharedSection
  sharedUsage?: PageUsage[]
  canShareSection?: boolean
  canSaveReusable?: boolean
  canDelete?: boolean
  canAddInside?: boolean
  reusable?: {
    name: string
    modified: boolean
    hasOverrides: boolean
    isCopyRoot: boolean
    isProductCard: boolean
    usedOn: PageUsage[]
  }
  editingMain?: boolean
  productCardId?: string
  catalogProduct?: CatalogProduct
  catalogProducts: CatalogProduct[]
  catalogFields?: Partial<BlockProps>
}>()

const emit = defineEmits<{
  updateField: [key: EditorField['key'], value: string | boolean]
  updateFields: [changes: Record<string, string | boolean>]
  endTextEdit: []
  updateInteraction: [changes: Pick<Partial<BlockProps>, 'action' | 'searchDelay' | 'searchTarget'>]
  shareSection: []
  detachSection: []
  editCatalogProduct: []
  linkCatalogProduct: [id: string]
  manageCatalog: []
  saveReusable: []
  delete: []
  addInside: []
  resetReusable: []
  publishReusable: []
  detachReusable: []
  editMainComponent: []
  selectComponentCopy: []
  selectContent: [id: string]
  openPage: [page: PageUsage]
  updateContainerStyle: [changes: Partial<ContainerStyle>]
  updateDashboardData: [id: string, source: string]
  updateLayerStyle: [scope: LayerStyleScope, changes: LayerAppearance | undefined]
}>()

const tab = defineModel<'auto' | 'content' | 'design' | 'actions'>('view', { default: 'auto' })

const hasActions = computed(() =>
  ['button', 'tableSearch', 'storeSearch'].includes(props.selectedNode?.type ?? ''),
)

const currentTab = computed(() =>
  tab.value === 'auto' || (tab.value === 'actions' && !hasActions.value) ? 'content' : tab.value,
)

const sectionContent = computed(() => {
  const node = props.selectedNode

  return node?.type === 'container'
    ? flattenLayoutNodes(node.children).filter((layer) => layer.type !== 'container')
    : []
})

const styleScope = defineModel<LayerStyleScope>('styleScope', { default: 'base' })

const isSharedRoot = computed(() =>
  Boolean(props.sharedSection && props.sharedSection.id === props.selectedNode?.id),
)

const removalLabel = computed(() => {
  if (isSharedRoot.value) {
    return 'Remove from page'
  }

  return props.selectedNode?.reusableComponentId ? 'Remove copy' : 'Delete layer'
})

const designTab = useTemplateRef('designTab')
const heading = useTemplateRef('heading')

function focusDesign() {
  designTab.value?.focus()
}

function focusHeading() {
  heading.value?.focus()
}

defineExpose({ focusDesign, focusHeading })
</script>

<template>
  <section class="workspace-inspector" aria-labelledby="properties">
    <div class="workspace-inspector-header">
      <h2 id="properties" ref="heading" tabindex="-1" class="m-0 text-sm font-semibold">
        Properties
      </h2>
      <div v-if="selectedNode" class="workspace-inspector-context">
        <ComponentGlyph :type="selectedNode.type" />
        <div class="min-w-0 flex-1">
          <p class="m-0 truncate text-[0.8125rem] font-semibold" :title="layerTitle(selectedNode)">
            {{ layerTitle(selectedNode) }}
          </p>
          <p
            v-if="layerTitle(selectedNode) !== componentRegistry[selectedNode.type].label"
            class="m-0 text-xs text-muted"
          >
            {{ componentRegistry[selectedNode.type].label }}
          </p>
        </div>
        <button
          v-if="canDelete"
          type="button"
          class="toolbar-button workspace-inspector-delete"
          :aria-label="removalLabel"
          :title="removalLabel"
          @click="emit('delete')"
        >
          <WorkspaceIcon name="trash" />
        </button>
      </div>
      <div
        v-if="canAddInside || (sectionId && selectedNode?.id !== sectionId)"
        class="mt-2 flex flex-wrap gap-1.5"
      >
        <button v-if="canAddInside" type="button" class="toolbar-button" @click="emit('addInside')">
          <WorkspaceIcon name="plus" />
          Add inside
        </button>
        <button
          v-if="sectionId && selectedNode?.id !== sectionId"
          class="toolbar-button"
          type="button"
          @click="emit('selectContent', sectionId)"
        >
          Back to section
        </button>
      </div>
      <ComponentUsage
        v-if="sharedSection"
        class="mb-2"
        :name="sharedSection.name || sharedSection.props.text || 'Page section'"
        :pages="sharedUsage ?? []"
        expanded
        @open-page="emit('openPage', $event)"
      />
      <div v-if="reusable" class="mb-2 grid gap-1.5">
        <p v-if="reusable.isProductCard" class="m-0 text-xs text-muted">
          Design changes here apply to this card.
        </p>
        <p v-else class="m-0 truncate text-xs text-muted" :title="reusable.name">
          Linked to {{ reusable.name }}
        </p>
        <ComponentUsage
          :name="reusable.name"
          :pages="reusable.usedOn"
          show-copies
          expanded
          @open-page="emit('openPage', $event)"
        />
        <div class="flex flex-wrap gap-1.5">
          <button
            v-if="!reusable.isCopyRoot"
            type="button"
            class="toolbar-button"
            @click="emit('selectComponentCopy')"
          >
            {{ reusable.isProductCard ? 'Select card' : 'Select copy' }}
          </button>
          <button type="button" class="toolbar-button" @click="emit('editMainComponent')">
            {{ reusable.isProductCard ? 'Edit all linked cards' : 'Edit main component' }}
          </button>
        </div>
      </div>
      <div v-if="selectedNode" class="inspector-tabs" role="group" aria-label="Property view">
        <button type="button" :aria-pressed="currentTab === 'content'" @click="tab = 'content'">
          Content
        </button>
        <button
          ref="designTab"
          type="button"
          :aria-pressed="currentTab === 'design'"
          @click="tab = 'design'"
        >
          Design
        </button>
        <button
          v-if="hasActions"
          type="button"
          :aria-pressed="currentTab === 'actions'"
          @click="tab = 'actions'"
        >
          Actions
        </button>
      </div>
    </div>
    <div v-if="selectedNode" class="workspace-inspector-body">
      <template v-if="currentTab === 'content'">
        <div class="inspector-sections">
          <ComponentProperties
            :key="selectedNode.id"
            :node="selectedNode"
            :nodes="nodes"
            :catalog-fields="catalogFields"
            @update-field="(key, value) => emit('updateField', key, value)"
            @update-fields="emit('updateFields', $event)"
            @end-text-edit="emit('endTextEdit')"
            @update-dashboard-data="(id, source) => emit('updateDashboardData', id, source)"
            @show-actions="tab = 'actions'"
          />
        </div>
        <section
          :key="selectedNode.id"
          class="inspector-sections style-section"
          aria-labelledby="layer-spacing"
        >
          <h3 id="layer-spacing" class="style-section-label">Spacing</h3>
          <div class="style-section-content">
            <div class="style-pair">
              <LayerSpacingField
                label="Margin"
                :class="{ 'style-field-wide': selectedNode.type === 'container' }"
                :value="selectedNode.style?.base?.margin"
                @change="emit('updateLayerStyle', 'base', { margin: $event })"
              />
              <LayerSpacingField
                v-if="selectedNode.type !== 'container'"
                label="Padding"
                :value="selectedNode.style?.base?.padding"
                @change="emit('updateLayerStyle', 'base', { padding: $event })"
              />
            </div>
            <ContainerSpacingFields
              v-if="selectedNode.type === 'container'"
              :settings="selectedNode.props"
              padding-label="Padding"
              @change="emit('updateContainerStyle', $event)"
            />
          </div>
        </section>
        <details
          v-if="sectionContent.length"
          :key="`content-${selectedNode.id}`"
          class="inspector-sections style-section"
        >
          <summary>Section content <WorkspaceIcon name="chevron" /></summary>
          <div class="style-section-content grid gap-2">
            <button
              v-for="layer in sectionContent"
              :key="layer.id"
              class="toolbar-button text-left"
              type="button"
              @click="emit('selectContent', layer.id)"
            >
              {{ layerTitle(layer) }}
            </button>
          </div>
        </details>
        <PropertySelection
          :selected-node="selectedNode"
          :has-shared-section="Boolean(sharedSection)"
          :shared-root="isSharedRoot"
          :can-share-section="canShareSection"
          :can-save-reusable="canSaveReusable"
          :reusable="reusable"
          :editing-main="editingMain"
          :product-card-id="productCardId"
          :catalog-product="catalogProduct"
          :catalog-products="catalogProducts"
          @share-section="emit('shareSection')"
          @detach-section="emit('detachSection')"
          @edit-catalog-product="emit('editCatalogProduct')"
          @link-catalog-product="emit('linkCatalogProduct', $event)"
          @manage-catalog="emit('manageCatalog')"
          @save-reusable="emit('saveReusable')"
          @reset-reusable="emit('resetReusable')"
          @publish-reusable="emit('publishReusable')"
          @detach-reusable="emit('detachReusable')"
        />
      </template>
      <template v-else-if="currentTab === 'design'">
        <RecordDetailsProperties
          v-if="
            selectedNode.type === 'dataTable' &&
            selectedNode.props.bareData &&
            selectedNode.props.dashboardTable === 'manual' &&
            selectedNode.props.tableRowDetails
          "
          :settings="selectedNode.props"
          @change="(key, value) => emit('updateField', key, value)"
          @blur="emit('endTextEdit')"
        />
        <LayerStyleInspector
          :key="selectedNode.id"
          v-model:scope="styleScope"
          :layer-style="selectedNode.style"
          :layout="selectedNode.type === 'container' ? selectedNode.props.layout : undefined"
          :heading="selectedNode.type === 'heading'"
          @change="(scope, changes) => emit('updateLayerStyle', scope, changes)"
        >
          <template #container>
            <ContainerProperties
              v-if="selectedNode.type === 'container'"
              :settings="selectedNode.props"
              @change="emit('updateContainerStyle', $event)"
            />
          </template>
        </LayerStyleInspector>
        <details :key="`css-${selectedNode.id}`" class="inspector-sections style-section">
          <summary>Custom CSS <WorkspaceIcon name="chevron" /></summary>
          <LayerCustomCss
            :scope="styleScope"
            :layer-style="selectedNode.style"
            @change="(scope, changes) => emit('updateLayerStyle', scope, changes)"
          />
        </details>
      </template>
      <BuilderInteractions
        v-else
        :key="selectedNode.id"
        :node="selectedNode"
        :pages="pages"
        :page-name="pageName"
        :nodes="nodes"
        @change="emit('updateInteraction', $event)"
      />
    </div>
    <div v-else class="workspace-inspector-body">
      <div class="workspace-inspector-empty">
        <span class="workspace-inspector-empty-icon"><WorkspaceIcon name="cursor" /></span>
        <p class="m-0 text-[0.8125rem] font-semibold">No layer selected</p>
        <p class="m-0 text-xs leading-normal text-muted">
          Select a layer on the canvas or in Layers to edit its properties.
        </p>
      </div>
    </div>
  </section>
</template>
