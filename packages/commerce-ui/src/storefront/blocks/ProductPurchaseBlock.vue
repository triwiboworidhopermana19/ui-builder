<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { payOnDeliveryLabel } from '@ui-builder/commerce/orderPayment'
import { maxBagQuantity } from '@ui-builder/commerce/shoppingBag'
import { formatMoney } from '../checkout/usePrototypeCommerce'
import { pageRuntimeKey } from '@ui-builder/vue-runtime/page-runtime'
import { productCardKey, storefrontCheckoutKey, productPageKey, storefrontKey } from '../storefront'

const props = defineProps<{ sku?: string; title?: string; text?: string; showQuantity?: boolean }>()
const storefront = inject(storefrontKey)
const product = inject(productCardKey, null)
const productPage = inject(productPageKey, false)
const checkout = inject(storefrontCheckoutKey, null)
const runtime = inject(pageRuntimeKey)
const selected = ref(1)
const title = computed(() => props.title ?? product?.value.title ?? 'product')
const sku = computed(() => props.sku ?? '')
const merchandise = computed(() => storefront?.commerce.product(sku.value))
const quantity = computed(() => storefront?.quantity(sku.value) ?? 0)
const showCount = computed(() => props.showQuantity || Boolean(product))
const stock = computed(() => merchandise.value?.stock ?? 0)
const quantityLimit = computed(() => Math.min(stock.value, maxBagQuantity))
const subtotal = computed(() =>
  merchandise.value ? formatMoney(merchandise.value.price * selected.value) : '—',
)
const canBuy = computed(() =>
  Boolean(storefront?.preview.value && selected.value <= quantityLimit.value),
)
const canAdd = computed(
  () => canBuy.value && selected.value + quantity.value <= quantityLimit.value,
)
watch(
  quantityLimit,
  (available) => (selected.value = Math.max(1, Math.min(selected.value, available))),
)

function addSelected() {
  if (canAdd.value) storefront?.changeQuantity(sku.value, selected.value)
}

function buyNow() {
  if (!canBuy.value || !storefront) return
  const item = { sku: sku.value, quantity: selected.value }
  const pageId = storefront.checkoutPageId.value
  if (pageId && runtime?.href(pageId)) {
    storefront.startDirectCheckout(pageId, item)
    runtime.navigate(pageId)
  } else {
    checkout?.(item)
  }
}

function openBag(event: MouseEvent) {
  const control = event.currentTarget as HTMLElement
  control.closest('dialog')?.close()
  const page = control.closest('[data-product-page]') ?? control.ownerDocument
  const button = page.querySelector<HTMLButtonElement>('[data-storefront-bag]:enabled')
  if (button) button.click()
  else checkout?.()
}
</script>

<template>
  <section v-if="productPage && storefront?.enabled.value" class="product-purchase-panel">
    <h2>Order this item</h2>
    <div class="product-purchase-row">
      <div class="product-stepper" role="group" aria-label="Quantity">
        <button
          type="button"
          aria-label="Decrease quantity"
          :disabled="selected <= 1"
          @click="selected--"
        >
          −
        </button>
        <output aria-label="Selected quantity">{{ selected }}</output>
        <button
          type="button"
          aria-label="Increase quantity"
          :disabled="selected >= quantityLimit"
          @click="selected++"
        >
          +
        </button>
      </div>
      <span>
        {{ merchandise ? `${stock} in stock` : 'Unavailable' }}
      </span>
    </div>
    <div class="product-purchase-row product-purchase-subtotal">
      <span>Subtotal</span>
      <strong>{{ subtotal }}</strong>
    </div>
    <button type="button" class="product-primary-action" :disabled="!canAdd" @click="addSelected">
      {{
        merchandise && stock === 0
          ? 'Sold out'
          : canBuy && !canAdd
            ? 'Stock already in bag'
            : text || 'Add to bag'
      }}
    </button>
    <button
      v-if="checkout"
      type="button"
      class="product-secondary-action"
      :disabled="!canBuy"
      @click="buyNow"
    >
      Buy now
    </button>
    <p class="product-payment-note" aria-live="polite">
      {{ quantity ? `${quantity} in your bag · ${payOnDeliveryLabel}` : payOnDeliveryLabel }}
    </p>
  </section>
  <div
    v-else-if="storefront && (storefront.enabled.value || !storefront.preview.value)"
    class="grid gap-2"
  >
    <button
      type="button"
      :disabled="!storefront.preview.value || !merchandise || quantity >= quantityLimit"
      :aria-label="`Add ${title} to bag`"
      class="min-h-9 cursor-pointer rounded-md border border-[#bfd0c3] bg-[#f1f6ee] px-2 text-sm font-semibold text-[#244537] enabled:hover:bg-[#e5eee2] focus-visible:outline-2 disabled:cursor-default disabled:opacity-60"
      @click="storefront.changeQuantity(sku, 1)"
    >
      {{
        merchandise?.stock === 0
          ? 'Sold out'
          : merchandise && quantity >= quantityLimit
            ? 'All available in bag'
            : storefront.preview.value && !merchandise
              ? 'Unavailable'
              : text || 'Add to bag'
      }}
    </button>
    <p v-if="showCount && quantity" class="m-0 text-sm text-muted" aria-live="polite">
      {{ quantity }} in your bag
    </p>
    <button
      v-if="product && quantity"
      class="toolbar-button text-sm"
      type="button"
      @click="openBag"
    >
      View bag
    </button>
  </div>
</template>
