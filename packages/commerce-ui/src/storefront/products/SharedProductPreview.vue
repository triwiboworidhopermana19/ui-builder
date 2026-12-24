<script setup lang="ts">
import { useCommerceRenderers } from '../../commerce-renderers'
import { computed, onMounted, onUnmounted, provide, ref, shallowRef, useTemplateRef } from 'vue'
import { resolveCatalogNodes } from '@ui-builder/commerce/catalogProducts'
import { createBlockNode } from '@ui-builder/project-preset/library'
import { storefrontHeaderLayer } from '@ui-builder/commerce/marketplaceLayers'
import { productParameter } from '@ui-builder/commerce/navigation'
import { pageRuntimeKey } from '@ui-builder/vue-runtime/page-runtime'
import { readProductShare } from './product-share'
import type { BuilderPage } from '@ui-builder/project-preset'
import { provideStorefront, storefrontCheckoutKey } from '../storefront'
import CheckoutDialog from '../checkout/CheckoutDialog.vue'

import ProductDetailPage from './ProductDetailPage.vue'

const loaded = shallowRef<Awaited<ReturnType<typeof readProductShare>>>()
const loading = ref(true)
const size = ref({ width: 390, height: 844 })
const preview = ref(true)
const checkout = useTemplateRef('checkout')
const products = computed(() => (loaded.value ? [loaded.value.product] : []))
const card = computed(() => {
  const share = loaded.value
  if (!share) return
  const [card] = resolveCatalogNodes([share.node], new Map([[share.product.id, share.product]]))
  return card?.type === 'container' ? card : undefined
})
const page = computed<BuilderPage>(() => {
  const share = loaded.value
  const header =
    share &&
    createBlockNode(storefrontHeaderLayer(share.brand || 'Store', ''), () => crypto.randomUUID())
  return {
    id: 'shared-product',
    name: 'Product',
    slug: 'product',
    version: 1,
    nodes: header && card.value ? [header, card.value] : [],
  }
})
const storefront = provideStorefront(
  page,
  preview,
  computed(() => [page.value]),
  products,
)
provide(storefrontCheckoutKey, (item, step) => checkout.value?.open(item, step))
provide(pageRuntimeKey, {
  preview,
  product: ref(),
  href: () => undefined,
  navigate: () => {},
  isCurrent: () => false,
  back: () => {},
  searchTargets: new Map(),
  arrivalFilter: ref(undefined),
  productHref: () => undefined,
  openProduct: () => {},
  closeProduct: () => {},
})

function resize() {
  size.value = {
    width: Math.min(1280, document.documentElement.clientWidth),
    height: window.innerHeight,
  }
}

onMounted(async () => {
  resize()
  window.addEventListener('resize', resize)
  const share = await readProductShare(window.location.hash)
  const slug = new URL(window.location.href).searchParams.get(productParameter)
  if (share && slug === share.product.slug) loaded.value = share
  loading.value = false
  if (loaded.value)
    document.title = [loaded.value.product.name, loaded.value.brand].filter(Boolean).join(' · ')
})
onUnmounted(() => window.removeEventListener('resize', resize))
const { Viewport } = useCommerceRenderers()
</script>

<template>
  <div class="workspace min-h-screen bg-white">
    <component
      :is="Viewport"
      v-if="loaded && card"
      :title="loaded.product.name"
      :width="size.width"
      :height="size.height"
    >
      <ProductDetailPage
        :node="card"
        :catalog-product="loaded.product"
        :viewport-width="size.width"
        standalone
      />
      <CheckoutDialog v-if="storefront.enabled.value" ref="checkout" />
    </component>
    <main v-else class="mx-auto grid w-full max-w-120 gap-3 px-4 py-12">
      <p v-if="loading" role="status">Loading product…</p>
      <template v-else>
        <h1 class="m-0 text-2xl font-semibold">Product unavailable</h1>
        <p class="m-0 text-sm text-muted">
          This product link may be incomplete. Ask the sender for a new link.
        </p>
      </template>
    </main>
  </div>
</template>
