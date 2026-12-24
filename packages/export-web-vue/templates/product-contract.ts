export interface ProductPhoto {
  src: string
  alt: string
}

export interface Product {
  slug: string
  sku: string
  name: string
  category: string
  maker: string
  description?: string
  price: { label: string; minorUnits: number | null }
  photos: ProductPhoto[]
  thumbnail?: ProductPhoto
  relatedSlugs: string[]
}
