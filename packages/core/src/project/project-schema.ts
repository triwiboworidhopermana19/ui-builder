import * as v from 'valibot'
import type { ExtensionRegistry } from '../components/extensions.ts'
import { layoutDocumentSchema } from '../layout/layout-schema.ts'
import type { validateLayout, ContainerNode, LayoutNode } from '../layout/layout.ts'
import { createReusableComponentsSchema } from '../library/reusable-components.ts'
import { urlSlug } from './url-slug.ts'
import { displayNameSchema } from '../validation.ts'

export type SharedSection = ContainerNode

function isSharedSection(node: LayoutNode): node is SharedSection {
  return node.type === 'container' && !node.reusableComponentId
}

function createSharedSectionsSchema(
  extensions: ExtensionRegistry | undefined,
  decodeLayout: typeof validateLayout,
) {
  return v.pipe(
    v.array(v.unknown()),
    v.rawTransform<unknown[], SharedSection[]>(({ dataset, addIssue, NEVER }) => {
      const layout = decodeLayout({ version: 1, nodes: dataset.value }, true, extensions)

      if (layout?.nodes.every(isSharedSection)) {
        return layout.nodes
      }

      addIssue({ message: 'Shared sections must be valid containers with independent roots.' })
      return NEVER
    }),
  )
}

const savedPageSchema = v.object({
  version: v.literal(1),
  id: v.pipe(
    v.string(),
    v.check((id) => id.trim().length > 0),
  ),
  name: displayNameSchema,
  slug: v.pipe(
    v.string(),
    v.nonEmpty(),
    v.check((slug) => urlSlug(slug) === slug),
  ),
  nodes: v.array(v.unknown()),
})

function createSavedProjectSchema(
  extensions: ExtensionRegistry | undefined,
  decodeLayout: typeof validateLayout,
) {
  return v.looseObject({
    version: v.literal(2),
    homePageId: v.string(),
    pages: v.array(savedPageSchema),
    sharedSections: v.optional(createSharedSectionsSchema(extensions, decodeLayout), () => []),
    reusableComponents: v.optional(
      createReusableComponentsSchema(extensions, decodeLayout),
      () => [],
    ),
  })
}

export function createProjectJsonSchema(
  extensions: ExtensionRegistry | undefined,
  decodeLayout: typeof validateLayout,
) {
  return v.variant('version', [
    layoutDocumentSchema,
    createSavedProjectSchema(extensions, decodeLayout),
  ])
}

export const sharedSectionReferenceSchema = v.object({ sharedSectionId: v.string() })

export type SavedProject = v.InferOutput<ReturnType<typeof createSavedProjectSchema>>
export type SavedPage = v.InferOutput<typeof savedPageSchema>
export type SavedLayout = v.InferOutput<typeof layoutDocumentSchema>
