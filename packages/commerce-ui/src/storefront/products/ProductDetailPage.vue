<script setup lang="ts">
import { useCommerceRenderers } from '../../commerce-renderers'
import { computed, inject, onMounted, provide, useTemplateRef } from 'vue'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import { formatMoney } from '../checkout/usePrototypeCommerce'
import type { LayoutNode } from '@ui-builder/core/layout'
import { isPlainLinkClick, pageRuntimeKey } from '@ui-builder/vue-runtime/page-runtime'
import {
  productDescriptionLayers,
  readProductCard,
  summarizeProductReviews,
} from '@ui-builder/commerce/marketplaceLayers'
import { describePrototypeDelivery } from '@ui-builder/commerce/prototype-checkout'
import { productCardKey, productPageKey, storefrontKey } from '../storefront'

import ProductPriceBlock from '../blocks/ProductPriceBlock.vue'

import ProductReviews from './ProductReviews.vue'
import ShareProductLink from './ShareProductLink.vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import { useProductGallery } from './useProductGallery'
import { useRelatedProducts } from './useRelatedProducts'

const props = defineProps<{
  node: LayoutNode & { type: 'container' }
  viewportWidth: number
  catalogProduct?: CatalogProduct
  standalone?: boolean
  showLoading?: boolean
}>()
const storefront = inject(storefrontKey)
const runtime = inject(pageRuntimeKey)
const heading = useTemplateRef('heading')
const catalogProduct = computed(() => props.catalogProduct)
const product = computed(() => ({
  id: props.node.id,
  ...readProductCard(props.node.children, props.node.name),
}))
provide(productCardKey, product)
provide(productPageKey, true)
const detailsLayers = computed(() =>
  productDescriptionLayers(product.value.details ? [product.value.details] : []),
)
const { gallery, photo, selectedPhoto } = useProductGallery(product, catalogProduct)
const productCards = computed(() => storefront?.productCards.value ?? [])
const productKey = computed(
  () => props.node.props.catalogProductId || product.value.sku || props.node.id,
)
const related = useRelatedProducts({
  productCards,
  currentKey: productKey,
  category: computed(() => product.value.category),
  productSlug: (id) => storefront?.productSlug(id),
  productHref: (slug) => runtime?.productHref(slug),
})
const shipping = computed(() => storefront?.commerce.shipping.value)
const rating = computed(() => summarizeProductReviews(product.value.reviews).average)
const storeName = computed(() => storefront?.brand.value || 'Store')

function showReviews() {
  const document = heading.value?.ownerDocument
  const target = document?.getElementById('product-reviews-heading')
  const viewport = document?.defaultView
  if (!target || !viewport) return
  target.focus({ preventScroll: true })
  viewport.scrollTo({
    top: viewport.scrollY + target.getBoundingClientRect().top - 16,
    behavior: viewport.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  })
}

function openRelated(event: MouseEvent, entry: (typeof related.value)[number]) {
  const trigger = event.currentTarget as HTMLElement
  if (entry.href && entry.slug && runtime) {
    if (!isPlainLinkClick(event)) return
    event.preventDefault()
    runtime.openProduct(entry.slug, trigger)
  } else storefront?.openProduct(entry.id, trigger)
}

function closeProduct(collection?: string) {
  if (runtime?.product.value && runtime.product.value === props.catalogProduct?.slug)
    runtime.closeProduct(collection)
  else void storefront?.closeProduct(collection)
}

function relatedPrice(entry: (typeof related.value)[number]) {
  const merchandise = entry.sku && storefront?.commerce.product(entry.sku)
  return merchandise ? formatMoney(merchandise.price) : entry.price
}

onMounted(() => {
  heading.value?.ownerDocument.defaultView?.scrollTo({ top: 0, behavior: 'instant' })
  heading.value?.focus({ preventScroll: true })
})
const { Image, Layers } = useCommerceRenderers()
</script>

<template>
  <article data-product-page class="product-page">
    <header class="product-page-top">
      <div class="product-page-actions">
        <button
          v-if="!standalone"
          type="button"
          class="product-toolbar-button"
          aria-label="Back to store"
          @click="closeProduct()"
        >
          <WorkspaceIcon name="back" />
          <span class="product-action-full">Back to store</span>
          <span class="product-action-short">Back</span>
        </button>
        <span v-else class="product-page-name font-semibold">{{ storeName }}</span>
        <ShareProductLink
          v-if="catalogProduct"
          :product="catalogProduct"
          :node="node"
          :brand="storeName"
        />
        <div v-if="storefront?.bag.value" class="product-page-bag">
          <component
            :is="Layers"
            :nodes="[storefront.bag.value]"
            :viewport-width="viewportWidth"
            preview
          />
        </div>
      </div>
      <nav v-if="!standalone" aria-label="Breadcrumb" class="product-breadcrumb">
        <ol>
          <li>
            <button type="button" class="product-text-link" @click="closeProduct('')">
              {{ storeName }}
            </button>
          </li>
          <li v-if="product.category">
            <WorkspaceIcon name="chevron" class="size-3" />
            <button type="button" class="product-text-link" @click="closeProduct(product.category)">
              {{ product.category }}
            </button>
          </li>
          <li aria-current="page">
            <WorkspaceIcon name="chevron" class="size-3" /><span>{{ product.title }}</span>
          </li>
        </ol>
      </nav>
    </header>

    <div class="product-page-grid">
      <div class="product-showcase">
        <div class="grid min-w-0 content-start gap-3">
          <component
            :is="Image"
            class="product-detail-photo"
            :text="photo?.text || product.title"
            :image-source="photo?.imageSource"
            image-ratio="square"
            image-fit="contain"
            transparent-image
          />
          <div
            v-if="gallery.length"
            class="product-thumbnails"
            aria-label="Product images"
            role="group"
          >
            <button
              v-for="(image, index) in gallery"
              :key="image.imageSource"
              type="button"
              :aria-label="`Show product image ${index + 1}`"
              :aria-pressed="selectedPhoto === index"
              @click="selectedPhoto = index"
            >
              <img :src="image.imageSource" alt="" referrerpolicy="no-referrer" />
            </button>
          </div>
        </div>

        <div class="grid min-w-0 content-start gap-4">
          <div class="product-intro">
            <p v-if="product.category" class="product-category-label">{{ product.category }}</p>
            <h1 ref="heading" tabindex="-1" class="product-detail-title focus:outline-none">
              {{ product.title }}
            </h1>
            <button
              v-if="product.reviews.length"
              type="button"
              class="product-text-link product-rating-link"
              @click="showReviews"
            >
              <span class="review-stars" aria-hidden="true">★</span>
              {{ rating }} · {{ product.reviews.length }}
              {{ product.reviews.length === 1 ? 'review' : 'reviews' }}
            </button>
            <ProductPriceBlock :text="product.price" class="product-detail-price" />
          </div>
          <component
            :is="Layers"
            :nodes="detailsLayers"
            :viewport-width="viewportWidth"
            :show-loading="showLoading"
            preview
          />
          <section v-if="product.maker" class="product-meta-section">
            <span class="product-maker-initial" aria-hidden="true">{{
              product.maker.trim().charAt(0).toUpperCase()
            }}</span>
            <div class="min-w-0">
              <h2 class="m-0 text-xs font-medium text-muted">Made by</h2>
              <p class="m-0 font-semibold break-words">{{ product.maker }}</p>
            </div>
          </section>
          <section v-if="shipping" class="product-delivery-section">
            <h2>Delivery</h2>
            <p>{{ describePrototypeDelivery(shipping) }}</p>
          </section>
        </div>
      </div>

      <aside
        v-if="product.purchase && storefront?.enabled.value"
        class="product-order-rail"
        aria-label="Purchase options"
      >
        <component
          :is="Layers"
          :nodes="[product.purchase]"
          :viewport-width="viewportWidth"
          preview
        />
      </aside>

      <ProductReviews :reviews="product.reviews" :viewport-width="viewportWidth" />
    </div>

    <section
      v-if="related.length"
      class="product-related"
      aria-labelledby="related-products-heading"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="related-products-heading" class="m-0 text-2xl font-semibold tracking-tight">
          More from the store
        </h2>
        <button type="button" class="product-text-link" @click="closeProduct('')">
          View collection
        </button>
      </div>
      <div class="product-related-grid">
        <component
          :is="entry.href ? 'a' : 'button'"
          v-for="entry in related"
          :key="entry.id"
          :href="entry.href"
          :type="entry.href ? undefined : 'button'"
          class="product-related-card text-inherit no-underline"
          @click="openRelated($event, entry)"
        >
          <component
            :is="Image"
            :text="entry.image?.text ?? ''"
            :image-source="entry.image?.imageSource"
            image-ratio="square"
            image-fit="contain"
            transparent-image
          />
          <span class="font-semibold">{{ entry.title }}</span>
          <span class="text-sm text-muted">{{ relatedPrice(entry) }}</span>
        </component>
      </div>
    </section>
  </article>
</template>
