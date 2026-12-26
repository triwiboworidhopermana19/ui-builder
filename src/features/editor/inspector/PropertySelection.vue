<script setup lang="ts">
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import type { LayoutNode } from '@ui-builder/core/layout'

defineProps<{
  selectedNode: LayoutNode
  hasSharedSection: boolean
  sharedRoot: boolean
  canShareSection?: boolean
  canSaveReusable?: boolean
  reusable?: { name: string; modified: boolean; hasOverrides: boolean }
  editingMain?: boolean
  productCardId?: string
  catalogProduct?: CatalogProduct
  catalogProducts: CatalogProduct[]
}>()
const emit = defineEmits<{
  shareSection: []
  detachSection: []
  editCatalogProduct: []
  linkCatalogProduct: [id: string]
  manageCatalog: []
  saveReusable: []
  resetReusable: []
  publishReusable: []
  detachReusable: []
}>()

function linkCatalogProduct(event: Event) {
  emit('linkCatalogProduct', (event.currentTarget as HTMLSelectElement).value)
}
</script>

<template>
  <div v-if="canShareSection || canSaveReusable" class="flex flex-wrap gap-2 py-2">
    <button
      v-if="canShareSection"
      type="button"
      class="toolbar-button"
      aria-description="Edit the same section on every page that uses it."
      @click="emit('shareSection')"
    >
      Share across pages
    </button>
    <button
      v-if="canSaveReusable"
      type="button"
      class="toolbar-button"
      data-guide-control="save-reusable"
      aria-description="Create a main component with copies you can customize."
      @click="emit('saveReusable')"
    >
      Save as component
    </button>
  </div>
  <div v-if="hasSharedSection" class="flex flex-wrap items-center gap-2 py-2">
    <p class="m-0 text-xs text-muted">Edits to this section update every page using it.</p>
    <button v-if="sharedRoot" type="button" class="toolbar-button" @click="emit('detachSection')">
      Make independent
    </button>
  </div>
  <div
    v-if="!editingMain && (catalogProduct || selectedNode.id === productCardId)"
    class="grid gap-2 py-2 text-xs"
  >
    <label v-if="selectedNode.id === productCardId && catalogProducts.length" class="style-field">
      Catalog product
      <span class="style-input">
        <select
          :value="catalogProduct?.id ?? ''"
          data-guide-control="catalog-product"
          @change="linkCatalogProduct"
        >
          <option value="" :disabled="Boolean(reusable)">
            {{ reusable ? 'Choose a product' : 'Independent card' }}
          </option>
          <option v-for="product in catalogProducts" :key="product.id" :value="product.id">
            {{ product.name }}
          </option>
        </select>
      </span>
    </label>
    <p v-if="catalogProduct && selectedNode.id !== productCardId" class="m-0 text-muted">
      Product · {{ catalogProduct.name }}
    </p>
    <button
      v-if="catalogProduct || !reusable"
      type="button"
      class="toolbar-button justify-self-start"
      data-guide-control="edit-catalog-product"
      @click="emit('editCatalogProduct')"
    >
      {{ catalogProduct ? 'Edit product details' : 'Save to catalog' }}
    </button>
  </div>
  <button
    v-if="
      !editingMain && selectedNode.type === 'container' && selectedNode.props.layout === 'catalog'
    "
    type="button"
    class="toolbar-button my-2"
    @click="emit('manageCatalog')"
  >
    Manage catalog
  </button>
  <section v-if="reusable" :key="selectedNode.id" class="mt-2 rounded-lg bg-control p-2">
    <details class="w-full">
      <summary class="cursor-pointer py-1 text-xs font-medium text-muted">Copy options</summary>
      <div class="grid gap-1 pt-1">
        <p class="m-0 text-xs text-muted">Layer edits affect this copy.</p>
        <button
          v-if="reusable.hasOverrides"
          type="button"
          class="toolbar-button text-left"
          @click="emit('resetReusable')"
        >
          Reset this layer to default
        </button>
        <button
          v-if="reusable.modified"
          type="button"
          class="toolbar-button text-left"
          @click="emit('publishReusable')"
        >
          Use this layer as the default
        </button>
        <button type="button" class="toolbar-button text-left" @click="emit('detachReusable')">
          Unlink this copy
        </button>
      </div>
    </details>
  </section>
</template>
