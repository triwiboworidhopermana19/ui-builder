<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from '../../data/product-contract'
import { getProduct } from '../../data/products'
{{imports}}

interface ProductLayout {
  pageClass: string
  pageStyle?: string
  storeName: string
  listingUrl: string
  delivery: string
  rating: string
  purchase?: {
    limit: number
    stock: string
    payment: string
    checkoutUrl?: string
  }
}

const props = defineProps<{ product: Product{{layoutProp}} }>()

{{settings}}

const categoryUrl = computed(() => {
  const query = new URLSearchParams({ collection: props.product?.category ?? '' })

  return {{pageValue}}.listingUrl + '?' + query.toString()
})

const purchase = computed(() => {{pageValue}}.purchase)
const purchaseLimit = computed(() =>
  props.product?.price.minorUnits == null ? 0 : (purchase.value?.limit ?? 0),
)

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const related = computed(
  () => props.product?.relatedSlugs.map(getProduct).filter((item) => item !== undefined) ?? [],
)
</script>

<template>
  <main
    v-if="product"
    id="main-content"
    tabindex="-1"
    :class="page.pageClass"
    :style="page.pageStyle"
    :data-export-page="'product/' + product.slug"
  >
    <article class="product-page" data-product-page>
      <header class="product-page-top">
        <div class="product-page-actions">
          <a :href="page.listingUrl" class="product-toolbar-button" aria-label="Back to store">
            <{{icon}} name="back" />
            <span class="product-action-full">Back to store</span>
            <span class="product-action-short">Back</span>
          </a>
          <button
            type="button"
            class="product-toolbar-button"
            data-share-product
            aria-label="Share product"
          >
            <{{icon}} name="share" />
            <span class="product-action-full">Share product</span>
            <span class="product-action-short">Share</span>
          </button>
          {{bag}}
        </div>
        <nav aria-label="Breadcrumb" class="product-breadcrumb">
          <ol>
            <li>
              <a :href="page.listingUrl" class="product-text-link">{{ page.storeName }}</a>
            </li>
            <li v-if="product.category">
              <{{icon}} name="chevron" />
              <a :href="categoryUrl" class="product-text-link">{{ product.category }}</a>
            </li>
            <li aria-current="page">
              <{{icon}} name="chevron" />
              <span>{{ product.name }}</span>
            </li>
          </ol>
        </nav>
      </header>
      {{share}}
      <div class="product-page-grid">
        <div class="product-showcase">
          <div v-if="product.photos[0]" class="export-product-gallery-pane">
            <img
              :src="product.photos[0].src"
              :alt="product.photos[0].alt"
              class="export-product-photo"
              data-product-photo
            />
            <div class="product-thumbnails" role="group" aria-label="Product images">
              <button
                v-for="(photo, index) in product.photos"
                :key="photo.src"
                type="button"
                :data-gallery-source="photo.src"
                :data-gallery-alt="photo.alt"
                :aria-label="'Show product image ' + (index + 1)"
                :aria-pressed="index === 0"
              >
                <img :src="photo.src" alt="" loading="lazy" />
              </button>
            </div>
          </div>
          <div class="export-product-info">
            <header class="product-intro">
              <p v-if="product.category" class="product-category-label">{{ product.category }}</p>
              <h1 class="product-detail-title">{{ product.name }}</h1>
              <a
                v-if="page.rating"
                href="#product-reviews-heading"
                class="product-text-link product-rating-link"
                data-review-jump
              >
                <span class="review-stars" aria-hidden="true">★</span> {{ page.rating }}
              </a>
              <p
                v-if="product.price.label"
                class="product-detail-price"
                :data-sku-price="product.sku"
              >
                {{ product.price.label }}
              </p>
            </header>
            {{description}}
            <section v-if="product.maker" class="product-meta-section">
              <span class="product-maker-initial" aria-hidden="true">{{
                product.maker.trim().charAt(0).toUpperCase()
              }}</span>
              <div>
                <h2>Made by</h2>
                <p>{{ product.maker }}</p>
              </div>
            </section>
            <section class="product-delivery-section">
              <h2>Delivery</h2>
              <p>{{ page.delivery }}</p>
            </section>
          </div>
        </div>
        <aside
          v-if="purchase"
          class="product-order-rail export-product-order"
          aria-label="Purchase options"
        >
          <section
            class="product-purchase-panel"
            :data-product-unit-price="product.price.minorUnits"
            :data-product-quantity-limit="purchaseLimit || undefined"
            :data-cart-sku="product.sku"
            :data-cart-name="product.name"
            :data-cart-thumbnail="product.thumbnail?.src ?? product.photos[0]?.src"
          >
            <h2>Order this item</h2>
            <div class="product-purchase-row">
              <div class="product-stepper" role="group" aria-label="Quantity">
                <button type="button" aria-label="Decrease quantity" data-product-decrease disabled>
                  −
                </button>
                <output aria-label="Selected quantity">1</output>
                <button type="button" aria-label="Increase quantity" data-product-increase disabled>
                  +
                </button>
              </div>
              <span>{{ purchaseLimit ? purchase.stock : 'Unavailable' }}</span>
            </div>
            <div class="product-purchase-row product-purchase-subtotal">
              <span>Subtotal</span>
              <strong>{{
                product.price.minorUnits === null
                  ? '—'
                  : currency.format(product.price.minorUnits / 100)
              }}</strong>
            </div>
            {{purchaseAction}}
            <button
              type="button"
              class="product-secondary-action"
              data-cart-buy
              :data-cart-destination="purchase.checkoutUrl"
              :disabled="!purchase.checkoutUrl || !purchaseLimit"
            >
              Buy now
            </button>
            <p class="product-payment-note" data-cart-status aria-live="polite">{{ purchase.payment }}</p>
          </section>
        </aside>
        {{reviews}}
      </div>
      <section
        v-if="related.length"
        class="product-related"
        aria-labelledby="related-products-heading"
      >
        <div class="export-related-heading">
          <h2 id="related-products-heading">More from the store</h2>
          <a :href="page.listingUrl + '?collection='" class="product-text-link">View collection</a>
        </div>
        <div class="product-related-grid">
          <a
            v-for="item in related"
            :key="item.slug"
            class="product-related-card"
            :href="'#/product/' + item.slug"
          >
            <figure v-if="item.thumbnail">
              <img :src="item.thumbnail.src" :alt="item.thumbnail.alt" loading="lazy" />
            </figure>
            <strong>{{ item.name }}</strong>
            <span class="muted small" :data-sku-price="item.sku">{{ item.price.label }}</span>
          </a>
        </div>
      </section>
    </article>
    {{footers}}
  </main>
  <main v-else id="main-content" class="export-page" tabindex="-1">
    <h1>Product unavailable</h1>
  </main>
</template>
