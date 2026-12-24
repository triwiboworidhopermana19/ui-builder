import type { Product } from './product-contract'

const products: Record<string, Product> = {{products}}

export function getProduct(slug: string): Product | undefined {
  return Object.hasOwn(products, slug) ? products[slug] : undefined
}
