import { parseSharedProductJson } from '@ui-builder/project-preset'
import type { CatalogProduct, ProductCardNode } from '@ui-builder/commerce/catalogProducts'
import { productParameter, productSharePrefix } from '@ui-builder/commerce/navigation'

const maxShareBytes = 64 * 1024
const maxEncodedLength = 24_000
const base64UrlPattern = /^[a-zA-Z0-9_-]+$/
const shareSizeError = 'This product is too large to share.'

interface ProductShare {
  product: CatalogProduct
  node: ProductCardNode
  brand: string
}

export async function createProductShareUrl({ product, node, brand }: ProductShare) {
  const json = JSON.stringify({ version: 1, product, node, brand: brand.slice(0, 128) })
  const source = new Blob([json])
  if (source.size > maxShareBytes) throw new Error(shareSizeError)

  const stream = source.stream().pipeThrough(new CompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  const encoded = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
  if (encoded.length > maxEncodedLength) throw new Error(shareSizeError)

  const url = new URL(window.location.href)
  url.search = ''
  url.searchParams.set(productParameter, product.slug)
  url.hash = productSharePrefix + encoded
  return url.href
}

async function decompressShare(encoded: string) {
  const bytes = Uint8Array.from(
    atob(encoded.replaceAll('-', '+').replaceAll('_', '/')),
    (character) => character.charCodeAt(0),
  )
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })

  let size = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return text + decoder.decode()
      size += value.byteLength
      if (size > maxShareBytes) return
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

export async function readProductShare(hash: string): Promise<ProductShare | undefined> {
  if (!hash.startsWith(productSharePrefix)) return
  const encoded = hash.slice(productSharePrefix.length)
  if (encoded.length > maxEncodedLength || !base64UrlPattern.test(encoded)) return

  try {
    const decoded = await decompressShare(encoded)
    if (!decoded) return
    const shared = parseSharedProductJson(decoded)
    if (shared) return { brand: shared.brand, product: shared.product, node: shared.node }
  } catch {
    return undefined
  }
}
