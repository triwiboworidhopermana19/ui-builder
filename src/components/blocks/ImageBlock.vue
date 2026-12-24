<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { isPlainLinkClick, pageRuntimeKey } from '@ui-builder/vue-runtime/page-runtime'
import { libraryImageUrl } from '../../features/editor/library/library-image-url'

import { productCardKey, productPageKey, storefrontKey } from '@ui-builder/commerce-ui/storefront'

const props = withDefaults(
  defineProps<{
    text: string
    imageSource?: string
    description?: string
    imageRatio?: BlockProps['imageRatio']
    imageFit?: BlockProps['imageFit']
    transparentImage?: boolean
    opensProductDetails?: boolean
  }>(),
  { imageRatio: 'wide', imageFit: 'cover' },
)

const ratioClasses = {
  auto: '',
  wide: 'aspect-video',
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  gallery: 'aspect-[8/9]',
  landscape: 'aspect-[5/4]',
}

const product = inject(productCardKey, null)
const productPage = inject(productPageKey, false)
const storefront = inject(storefrontKey)
const runtime = inject(pageRuntimeKey)

const opensDetails = computed(() =>
  Boolean(
    props.opensProductDetails &&
    product?.value.details &&
    !productPage &&
    storefront?.preview.value,
  ),
)

const slug = computed(() => storefront?.productSlug(product?.value.catalogProductId))

const href = computed(() =>
  opensDetails.value && slug.value ? runtime?.productHref(slug.value) : undefined,
)

const wrapperTag = computed(() => {
  if (href.value) {
    return 'a'
  }

  return opensDetails.value ? 'button' : 'div'
})

function openProduct(event: MouseEvent) {
  const trigger = event.currentTarget as HTMLElement
  if (href.value && slug.value && runtime) {
    if (!isPlainLinkClick(event)) {
      return
    }

    event.preventDefault()
    runtime.openProduct(slug.value, trigger)
  } else if (product) {
    storefront?.openProduct(product.value.id, trigger)
  }
}

const failed = ref(false)

watch(
  () => props.imageSource,
  () => {
    failed.value = false
  },
)
</script>

<template>
  <figure class="m-0">
    <component
      :is="wrapperTag"
      :href="href"
      :type="opensDetails && !href ? 'button' : undefined"
      :aria-label="opensDetails ? `View details for ${product?.title}` : undefined"
      :class="{ 'product-image-trigger': opensDetails }"
      @click="opensDetails && openProduct($event)"
    >
      <img
        v-if="imageSource && !failed"
        :key="imageSource"
        :src="libraryImageUrl(imageSource)"
        :alt="text"
        class="block w-full rounded-lg"
        :class="[
          ratioClasses[imageRatio],
          imageFit === 'contain' ? 'object-contain' : 'object-cover',
          { 'bg-control': !transparentImage },
        ]"
        referrerpolicy="no-referrer"
        @error="failed = true"
      />
      <div
        v-else
        class="grid min-h-20 place-items-center rounded-lg border border-dashed border-edge bg-control p-3 text-center text-sm text-muted"
        :class="ratioClasses[imageRatio]"
      >
        {{ failed ? 'Image unavailable' : 'No image selected' }}
      </div>
    </component>
    <figcaption
      v-if="description"
      class="mt-2 text-sm leading-normal whitespace-pre-wrap text-muted"
    >
      {{ description }}
    </figcaption>
  </figure>
</template>
