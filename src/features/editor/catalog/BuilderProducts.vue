<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import ProductCatalogPicker from './ProductCatalogPicker.vue'
import ProductEditorDialog from './ProductEditorDialog.vue'

defineProps<{
  products: CatalogProduct[]
  usage: ReadonlyMap<string, number>
  save: (product: CatalogProduct, cardId?: string) => string | undefined
  remove: (id: string) => true | undefined
}>()
const emit = defineEmits<{ insert: [id: string] }>()

const catalogPicker = useTemplateRef('catalogPicker')
const productEditor = useTemplateRef('productEditor')

function open(product?: CatalogProduct, cardId?: string) {
  productEditor.value?.open(product, cardId)
}

function openCatalog() {
  catalogPicker.value?.openCatalog()
}

defineExpose({ open, openCatalog })
</script>

<template>
  <ProductCatalogPicker
    ref="catalogPicker"
    :products="products"
    :usage="usage"
    @add="open()"
    @edit="open"
    @insert="emit('insert', $event)"
  />
  <ProductEditorDialog
    ref="productEditor"
    :products="products"
    :usage="usage"
    :save="save"
    :remove="remove"
  />
</template>
