import { computed, ref, type ComputedRef } from 'vue'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import type { readProductCard } from '@ui-builder/commerce/marketplaceLayers'

type ProductCard = ReturnType<typeof readProductCard>

export function useProductGallery(
  product: ComputedRef<ProductCard>,
  catalogProduct: ComputedRef<CatalogProduct | undefined>,
) {
  const selectedPhoto = ref(0)
  const gallery = computed(() => {
    const additional = catalogProduct.value
      ? catalogProduct.value.gallery.map((photo) => ({
          imageSource: photo.source,
          text: photo.alt,
        }))
      : product.value.gallery
    const images = [product.value.image, ...additional].filter(
      (image): image is NonNullable<typeof image> => Boolean(image?.imageSource),
    )
    return images.filter(
      (image, index) =>
        images.findIndex(({ imageSource }) => imageSource === image.imageSource) === index,
    )
  })
  const photo = computed(
    () => gallery.value[selectedPhoto.value] ?? gallery.value[0] ?? product.value.image,
  )

  return { gallery, photo, selectedPhoto }
}
