import * as v from 'valibot'
import type { ExtensionRegistry } from '@ui-builder/core'
import { createProjectReader } from '@ui-builder/core/project'
import { objectInputSchema } from '@ui-builder/core/validation'
import { catalogProductsSchema } from '@ui-builder/commerce/catalogSchema'
import {
  parseSharedProductJson as parseProduct,
  readSharedProductEnvelope as readProduct,
} from '@ui-builder/commerce/sharedProduct'
import { validateLayout, type LayoutNode } from '../layout/layout.ts'
import type { BuilderProject } from './project-types.ts'

function validCatalogLinks(nodes: LayoutNode[], products: ReadonlySet<string>): boolean {
  return nodes.every(
    (node) =>
      node.type !== 'container' ||
      ((!node.props.catalogProductId || products.has(node.props.catalogProductId)) &&
        validCatalogLinks(node.children, products)),
  )
}

const readPresetProject = createProjectReader({
  decodeLayout: validateLayout,
  featureCollections: ['products'],
  readFeatureData(saved) {
    const catalog = v.safeParse(
      v.optional(catalogProductsSchema, () => []),
      saved.products,
      { abortEarly: true },
    )
    if (!catalog.success) return

    const products = catalog.output
    const productIds = new Set(products.map(({ id }) => id))
    const legacyCommerce =
      v.is(objectInputSchema, saved.application) && Boolean(saved.application.commerce)
    const theme =
      saved.theme === 'pasar-sela' || legacyCommerce ? ('pasar-sela' as const) : undefined
    return {
      fields: { ...(theme && { theme }), products },
      validateLayers: (nodes) => validCatalogLinks(nodes, productIds),
    }
  },
})

export function readProjectJson(json: string, extensions?: ExtensionRegistry) {
  const restored = readPresetProject(json, extensions)
  if (!restored) return
  const { project, saved } = restored
  return { project, discardedBackend: saved.version === 2 && saved.application !== undefined }
}

export function parseProjectJson(
  json: string,
  extensions?: ExtensionRegistry,
): BuilderProject | undefined {
  return readProjectJson(json, extensions)?.project
}

export function readSharedProductEnvelope(value: unknown) {
  return readProduct(value, validateLayout)
}

export function parseSharedProductJson(json: string) {
  return parseProduct(json, validateLayout)
}
