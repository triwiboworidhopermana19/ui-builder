<script setup lang="ts">
import { computed, inject, ref, useId, useTemplateRef, watch } from 'vue'
import { formatMoney } from '../checkout/usePrototypeCommerce'
import { storefrontKey } from '../storefront'
import ProductPurchaseBlock from './ProductPurchaseBlock.vue'

const props = defineProps<{
  text: string
  description?: string
  imageSource?: string
  imageAlt?: string
  maker?: string
  price?: string
  productCategory?: string
  productLabel?: string
  sku?: string
  editorial?: boolean
}>()

const storefront = inject(storefrontKey)
const displayPrice = computed(() => {
  const product = props.sku ? storefront?.commerce.product(props.sku) : undefined
  return product ? formatMoney(product.price) : props.price
})
const attribution = computed(() => [props.maker, props.productCategory].filter(Boolean).join(' · '))
const quantity = computed(() => (props.sku ? (storefront?.quantity(props.sku) ?? 0) : 0))
const imageFailed = ref(false)
const dialog = useTemplateRef('productDialog')
const titleId = useId()

watch(
  () => props.imageSource,
  () => {
    imageFailed.value = false
  },
)

function openBag() {
  const details = dialog.value
  if (!details) return
  details.close()
  details.ownerDocument.querySelector<HTMLButtonElement>('[data-storefront-bag]')?.click()
}
</script>

<template>
  <article
    class="product-card min-w-0 bg-white"
    :class="editorial ? 'editorial-product' : 'overflow-hidden rounded-xl border border-edge'"
  >
    <component
      :is="editorial ? 'button' : 'div'"
      class="relative"
      :class="
        editorial
          ? 'group grid aspect-[8/9] w-full place-items-center rounded-xl border-0 bg-[#f2f3f2] p-0 enabled:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
          : 'aspect-[5/4] bg-[#f4f1eb]'
      "
      :type="editorial ? 'button' : undefined"
      :disabled="editorial ? !storefront?.preview.value : undefined"
      :aria-label="editorial ? `View details for ${text}` : undefined"
      @click="dialog?.showModal()"
    >
      <img
        v-if="imageSource && !imageFailed"
        :src="imageSource"
        :alt="imageAlt ?? ''"
        :class="
          editorial
            ? 'block h-[63%] w-[63%] object-contain motion-safe:transition-transform motion-safe:group-hover:scale-105'
            : 'block size-full object-cover'
        "
        referrerpolicy="no-referrer"
        @error="imageFailed = true"
      />
      <p v-else class="m-0 grid h-full place-items-center p-4 text-center text-sm text-muted">
        {{ imageFailed ? 'Image unavailable' : 'No product image' }}
      </p>
      <span
        v-if="productLabel && !editorial"
        class="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink"
      >
        {{ productLabel }}
      </span>
    </component>

    <div v-if="editorial" class="grid min-w-0 gap-1 pt-3">
      <div class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <h3 class="m-0 text-sm leading-snug font-medium min-[768px]:text-base">{{ text }}</h3>
        <p v-if="displayPrice" class="m-0 text-sm font-medium tabular-nums">{{ displayPrice }}</p>
      </div>
      <p v-if="maker" class="m-0 text-xs leading-snug text-muted min-[768px]:text-sm">
        {{ maker }}
      </p>
    </div>

    <div v-else class="grid min-w-0 gap-2 p-4">
      <p v-if="attribution" class="m-0 text-sm leading-normal text-muted">{{ attribution }}</p>
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 class="m-0 text-lg leading-tight">{{ text }}</h3>
        <p v-if="displayPrice" class="m-0 font-semibold text-ink">{{ displayPrice }}</p>
      </div>
      <details v-if="description" class="mt-1 border-0 border-t border-solid border-edge pt-2.5">
        <summary
          class="w-fit cursor-pointer rounded-sm text-sm font-semibold text-accent focus-visible:outline-2"
          :aria-label="`Details for ${text}`"
        >
          Product details
        </summary>
        <p class="mt-2 mb-0 text-sm leading-relaxed whitespace-pre-wrap text-muted">
          {{ description }}
        </p>
      </details>
      <ProductPurchaseBlock v-if="sku" :sku="sku" :title="text" />
    </div>

    <dialog
      v-if="editorial && storefront?.preview.value"
      ref="productDialog"
      :aria-labelledby="titleId"
      class="m-auto max-h-[85vh] w-[min(90vw,27rem)] overflow-y-auto rounded-xl border border-edge bg-white p-4 text-ink shadow-xl backdrop:bg-black/35"
    >
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 :id="titleId" class="m-0 text-xl">{{ text }}</h2>
          <p v-if="attribution" class="mt-1 mb-0 text-sm text-muted">{{ attribution }}</p>
        </div>
        <button class="toolbar-button text-sm" type="button" @click="dialog?.close()">Close</button>
      </div>
      <div
        v-if="imageSource && !imageFailed"
        class="mt-3 grid h-40 place-items-center rounded-lg bg-[#f2f3f2]"
      >
        <img
          :src="imageSource"
          :alt="imageAlt ?? ''"
          class="block max-h-[78%] max-w-[80%] object-contain"
          referrerpolicy="no-referrer"
        />
      </div>
      <p v-if="description" class="mt-3 mb-0 text-sm leading-relaxed whitespace-pre-wrap">
        {{ description }}
      </p>
      <p v-if="displayPrice" class="mt-3 mb-0 text-lg font-semibold">{{ displayPrice }}</p>
      <div v-if="sku && storefront.enabled.value" class="mt-3 grid gap-2">
        <ProductPurchaseBlock :sku="sku" :title="text" show-quantity />
        <button v-if="quantity" class="toolbar-button text-sm" type="button" @click="openBag">
          View bag
        </button>
      </div>
    </dialog>
  </article>
</template>
