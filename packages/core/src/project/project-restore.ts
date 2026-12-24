import * as v from 'valibot'
import type { ExtensionRegistry } from '../components/extensions.ts'
import {
  createProjectJsonSchema,
  sharedSectionReferenceSchema,
  type SavedLayout,
  type SavedPage,
  type SavedProject,
  type SharedSection,
} from './project-schema.ts'
import { restoreReusableInstances, type ReusableComponent } from '../library/reusable-components.ts'
import type { BuilderPage, BuilderProject } from './project-types.ts'
import { validateLayout, type LayoutNode } from '../layout/layout.ts'
import { objectInputSchema } from '../validation.ts'

export const maxProjectImportBytes = 4 * 1024 * 1024

const maxProjectLayers = 20_000
const maxProjectLayerDepth = 64
const maxProjectPages = 100
const maxProjectDefinitions = 1_000

function withinProjectComplexity(input: unknown, featureCollections: readonly string[]): boolean {
  if (!v.is(objectInputSchema, input)) {
    return true
  }

  if (input.version === 1) {
    return withinLayerRoots([input.nodes])
  }

  if (input.version !== 2) {
    return true
  }

  if (!Array.isArray(input.pages) || input.pages.length > maxProjectPages) {
    return false
  }

  for (const key of ['sharedSections', 'reusableComponents', ...featureCollections]) {
    const value = input[key]

    if (Array.isArray(value) && value.length > maxProjectDefinitions) {
      return false
    }
  }

  const roots = savedLayerRoots(input.pages, 'nodes')

  if (Array.isArray(input.sharedSections)) {
    roots.push(input.sharedSections)
  }

  if (Array.isArray(input.reusableComponents)) {
    roots.push(...savedLayerRoots(input.reusableComponents, 'root'))
  }

  return withinLayerRoots(roots)
}

function savedLayerRoots(entries: unknown[], key: 'nodes' | 'root'): unknown[] {
  return entries.filter((entry) => v.is(objectInputSchema, entry)).map((entry) => entry[key])
}

function withinLayerRoots(roots: unknown[]): boolean {
  const pending: { value: unknown; depth: number }[] = roots.map((value) => ({ value, depth: 0 }))
  let layers = 0

  while (pending.length) {
    const { value, depth } = pending.pop()!

    if (Array.isArray(value)) {
      for (const item of value) {
        pending.push({ value: item, depth })
      }

      continue
    }

    if (!v.is(objectInputSchema, value) || typeof value.type !== 'string' || !('props' in value)) {
      continue
    }

    layers += 1
    const layerDepth = depth + 1

    if (layers > maxProjectLayers || layerDepth > maxProjectLayerDepth) {
      return false
    }

    if (Array.isArray(value.children)) {
      pending.push({ value: value.children, depth: layerDepth })
    }
  }

  return true
}

interface ProjectFeatureData<Data extends object> {
  fields: Data
  validateLayers?: (nodes: LayoutNode[]) => boolean
}

export function createProjectReader<Data extends object>(options: {
  decodeLayout?: typeof validateLayout
  featureCollections?: readonly string[]
  readFeatureData: (
    saved: Readonly<Record<string, unknown>>,
  ) => ProjectFeatureData<Data> | undefined
}) {
  const { decodeLayout = validateLayout, featureCollections = [], readFeatureData } = options

  function createSchema(extensions?: ExtensionRegistry) {
    return v.pipe(
      v.string(),
      v.maxLength(maxProjectImportBytes),
      v.maxBytes(maxProjectImportBytes),
      v.parseJson(),
      v.check(
        (input) => withinProjectComplexity(input, featureCollections),
        'Project exceeds document or layer limits.',
      ),
      createProjectJsonSchema(extensions, decodeLayout),
    )
  }

  const schema = createSchema()

  return (json: string, extensions?: ExtensionRegistry) => {
    try {
      const result = v.safeParse(extensions ? createSchema(extensions) : schema, json, {
        abortEarly: true,
      })

      if (!result.success) {
        return
      }

      const saved = result.output

      const feature = readFeatureData(saved)

      if (!feature) {
        return
      }

      const { validateLayers = () => true } = feature

      const project =
        saved.version === 1
          ? restoreStandaloneLayout(saved, decodeLayout, extensions)
          : restoreProject(saved, { validateLayers, decodeLayout, extensions })

      if (!project) {
        return
      }

      if (saved.version === 1 && !validateLayers(project.pages[0].nodes)) {
        return
      }

      return { project: { ...project, ...feature.fields }, saved }
    } catch {
      return undefined
    }
  }
}

const readBasicProject = createProjectReader({ readFeatureData: () => ({ fields: {} }) })

export function readProjectJson(json: string, extensions?: ExtensionRegistry) {
  const result = readBasicProject(json, extensions)

  if (result) {
    return { project: result.project }
  }
}

export function parseProjectJson(json: string, extensions?: ExtensionRegistry) {
  return readProjectJson(json, extensions)?.project
}

function restoreStandaloneLayout(
  input: SavedLayout,
  decodeLayout: typeof validateLayout,
  extensions?: ExtensionRegistry,
): BuilderProject | undefined {
  const layout = decodeLayout(input, true, extensions)

  if (!layout) {
    return
  }

  if (!restoreReusableInstances(layout.nodes, new Map())) {
    return
  }

  return {
    version: 2,
    homePageId: 'home',
    pages: [{ ...layout, id: 'home', name: 'Home', slug: 'home' }],
    sharedSections: [],
    reusableComponents: [],
  }
}

interface ProjectRestoreOptions {
  validateLayers: (nodes: LayoutNode[]) => boolean
  decodeLayout: typeof validateLayout
  extensions?: ExtensionRegistry
}

interface PageRestoreContext extends ProjectRestoreOptions {
  sectionsById: ReadonlyMap<string, SharedSection>
  componentsById: ReadonlyMap<string, ReusableComponent>
}

function restoreProject(
  saved: SavedProject,
  options: ProjectRestoreOptions,
): BuilderProject | undefined {
  const { reusableComponents, sharedSections } = saved

  const { validateLayers } = options

  if (!reusableComponents.every(({ root }) => validateLayers([root]))) {
    return
  }

  const componentsById = new Map(reusableComponents.map((component) => [component.id, component]))

  if (!validateLayers(sharedSections)) {
    return
  }

  if (!restoreReusableInstances(sharedSections, componentsById)) {
    return
  }

  const context: PageRestoreContext = {
    sectionsById: new Map(sharedSections.map((section) => [section.id, section])),
    componentsById,
    ...options,
  }

  const pages: BuilderPage[] = []

  const pageIds = new Set<string>()
  const pageSlugs = new Set<string>()

  for (const savedPage of saved.pages) {
    if (pageIds.has(savedPage.id) || pageSlugs.has(savedPage.slug)) {
      return
    }

    const page = restorePage(savedPage, context)

    if (!page) {
      return
    }

    pages.push(page)

    pageIds.add(page.id)
    pageSlugs.add(page.slug)
  }

  if (!pageIds.has(saved.homePageId)) {
    return
  }

  return {
    version: 2,
    homePageId: saved.homePageId,
    pages,
    sharedSections,
    reusableComponents,
  }
}

function restorePage(
  page: SavedPage,
  { sectionsById, validateLayers, componentsById, decodeLayout, extensions }: PageRestoreContext,
): BuilderPage | undefined {
  const sectionsOnPage = new Map<number, SharedSection>()

  for (const [index, node] of page.nodes.entries()) {
    if (!node || typeof node !== 'object' || !('sharedSectionId' in node)) {
      continue
    }

    const reference = v.safeParse(sharedSectionReferenceSchema, node)

    if (!reference.success) {
      return
    }

    const section = sectionsById.get(reference.output.sharedSectionId)

    if (!section) {
      return
    }

    sectionsOnPage.set(index, section)
  }

  const layout = decodeLayout(
    {
      version: page.version,
      nodes: page.nodes.map((node, index) => sectionsOnPage.get(index) ?? node),
    },
    true,
    extensions,
  )

  if (!layout || !validateLayers(layout.nodes)) {
    return
  }

  if (!restoreReusableInstances(layout.nodes, componentsById)) {
    return
  }

  return {
    ...layout,
    nodes: layout.nodes.map((node, index) => sectionsOnPage.get(index) ?? node),
    id: page.id,
    name: page.name,
    slug: page.slug,
  }
}
