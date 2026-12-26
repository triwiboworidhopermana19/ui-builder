<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import type { LayoutNode } from '@ui-builder/core/layout'
import type { BuilderPage } from '@ui-builder/project-preset'
import { storefrontCheckoutKey } from '@ui-builder/commerce-ui/storefront'
import { CheckoutDialog, ProductDetailPage } from '@ui-builder/commerce-ui/preview'
import BuilderCanvasList from '../canvas/BuilderCanvasList.vue'
import BuilderViewport from '../canvas/BuilderViewport.vue'

const props = defineProps<{
  page: BuilderPage
  width: number
  height: number
  activeProduct?: Extract<LayoutNode, { type: 'container' }>
  catalogProduct?: CatalogProduct
  productUnavailable: boolean
  checkoutEnabled: boolean
  showLoading: boolean
  pickingLayer: boolean
  styles?: string
}>()

const emit = defineEmits<{
  frameKeydown: [event: KeyboardEvent]
  frameReady: []
  closeProduct: []
  pickLayer: [id: string]
}>()

const viewport = useTemplateRef('viewport')
const checkout = useTemplateRef('checkout')

provide(storefrontCheckoutKey, (item, step) => checkout.value?.open(item, step))
const productFooters = computed(() =>
  props.page.nodes.filter((node) => node.type === 'container' && node.props.landmark === 'footer'),
)

function focusPage(focusCatalog: boolean) {
  viewport.value?.focusPage(focusCatalog)
}

function pickLayer(event: MouseEvent | KeyboardEvent) {
  if (!props.pickingLayer) {
    return
  }

  // Preview elements belong to the iframe's document.
  const target = event.target as Element | null
  const layer = target?.closest<HTMLElement>('[data-preview-layer]')
  const id = layer?.dataset.previewLayer

  if (!id || ('key' in event && event.key === ' ' && target !== layer)) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
  emit('pickLayer', id)
}

function readScrollPosition() {
  return viewport.value?.readScrollPosition()
}

function restoreScrollPosition(position: ReturnType<typeof readScrollPosition>) {
  if (position) {
    viewport.value?.restoreScrollPosition(position)
  }
}

defineExpose({ focusPage, readScrollPosition, restoreScrollPosition })
</script>

<template>
  <BuilderViewport
    ref="viewport"
    class="workspace-preview-stage"
    title="Page preview"
    :width="width"
    :height="height"
    :styles="styles"
    @frame-keydown="emit('frameKeydown', $event)"
    @frame-ready="emit('frameReady')"
  >
    <div
      v-if="activeProduct"
      :key="activeProduct.id"
      class="preview-page-enter flex min-h-full flex-1 flex-col"
    >
      <ProductDetailPage
        :key="activeProduct.id"
        :node="activeProduct"
        :catalog-product="catalogProduct"
        :show-loading="showLoading"
        :viewport-width="width"
      />
      <div v-if="productFooters.length" class="product-preview-footer mt-auto pt-[0.65rem]">
        <BuilderCanvasList
          :nodes="productFooters"
          :viewport-width="width"
          :show-loading="showLoading"
          preview
        />
      </div>
    </div>
    <div
      v-show="!activeProduct && !productUnavailable"
      :key="page.id"
      class="contents"
      @click.capture="pickLayer"
      @keydown.enter.capture="pickLayer"
      @keydown.space.capture="pickLayer"
    >
      <BuilderCanvasList
        v-if="page.nodes.length"
        :key="page.id"
        :nodes="page.nodes"
        :viewport-width="width"
        :show-loading="showLoading"
        :picking-layer="pickingLayer"
        preview
        page-root
      />
      <p v-else class="text-muted">This page is empty.</p>
    </div>
    <section v-if="productUnavailable" class="mx-auto grid w-full max-w-120 gap-3 py-12">
      <h1 class="m-0 text-2xl font-semibold">Product unavailable</h1>
      <p class="m-0 text-sm text-muted">
        This link may have changed. Return to the store to browse available products.
      </p>
      <button type="button" class="toolbar-button justify-self-start" @click="emit('closeProduct')">
        Back to store
      </button>
    </section>
    <CheckoutDialog v-if="checkoutEnabled" ref="checkout" />
  </BuilderViewport>
</template>
