import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  copyProjectPage,
  diagnoseProjectNavigation,
  maxProjectImportBytes,
  parseProjectJson,
  readProjectJson,
  parseSharedProductJson,
  readSharedProductEnvelope,
  serializeProject,
} from '@ui-builder/project-preset'
import { newCatalogProduct } from '@ui-builder/commerce/catalogProducts'
import { findLayoutNode } from '@ui-builder/core/layout'

const page = { version: 1, id: 'home', name: 'Home', slug: 'home', nodes: [] }
const project = { version: 2, homePageId: 'home', pages: [page] }
const parse = (value) => parseProjectJson(JSON.stringify(value))

test('copying one page remaps its dependencies and links without replacing the destination', () => {
  const template = {
    id: 'summary-template',
    name: 'Order summary',
    root: {
      id: 'main-summary',
      type: 'heading',
      props: { text: 'Orders' },
    },
  }
  const product = { ...newCatalogProduct('sample-product'), name: 'Sample', sku: 'DEMO' }
  const source = parse({
    ...project,
    products: [product],
    reusableComponents: [template, { ...template, id: 'unused-component' }],
    pages: [
      page,
      {
        ...page,
        id: 'source-orders',
        slug: 'orders',
        name: 'Orders',
        nodes: [
          {
            id: 'summary-copy',
            type: 'heading',
            reusableComponentId: template.id,
            reusableLayerId: template.root.id,
            reusableOverrides: ['props.text'],
            props: { text: 'To pack' },
          },
          {
            id: 'table',
            type: 'container',
            props: { text: '', layout: 'tablePanel' },
            children: [],
          },
          {
            id: 'table-search',
            type: 'tableSearch',
            props: { text: 'Search orders', searchTarget: 'table' },
          },
          {
            id: 'card',
            type: 'container',
            props: { text: '', layout: 'product', catalogProductId: product.id },
            children: [],
          },
          {
            id: 'local-filter',
            type: 'button',
            props: {
              text: 'Packing queue',
              action: {
                kind: 'page',
                target: 'source-orders',
                filter: { target: 'table', key: 'search', value: 'To pack' },
              },
            },
          },
          {
            id: 'home-link',
            type: 'button',
            props: { text: 'Source home', action: { kind: 'page', target: 'home' } },
          },
        ],
      },
    ],
  })
  const destination = parse({
    ...project,
    products: [product],
    reusableComponents: [template],
    pages: [page, { ...page, id: 'destination-orders', slug: 'orders', name: 'Orders' }],
  })
  let nextId = 0
  const copied = copyProjectPage(destination, source, 'source-orders', () => `import-${++nextId}`)
  const restored = parseProjectJson(serializeProject(copied.project))
  assert.ok(restored)
  assert.equal(restored.homePageId, 'home')
  assert.equal(restored.pages.length, 3)
  assert.equal(copied.page.slug, 'orders-2')
  assert.equal(copied.page.name, 'Orders (2)')
  const [instance, table, search, card, local, missing] = restored.pages[2].nodes
  const importedTemplate = restored.reusableComponents[1]
  assert.equal(restored.reusableComponents.length, 2)
  assert.notEqual(importedTemplate.id, template.id)
  assert.equal(instance.reusableComponentId, importedTemplate.id)
  assert.equal(instance.reusableLayerId, importedTemplate.root.id)
  assert.equal(instance.props.text, 'To pack')
  assert.deepEqual(instance.reusableOverrides, ['props.text'])
  assert.notEqual(table.id, 'table')
  assert.equal(search.props.searchTarget, table.id)
  assert.equal(local.props.action.target, copied.page.id)
  assert.equal(local.props.action.filter.target, table.id)
  assert.notEqual(missing.props.action.target, 'home')
  assert.deepEqual(
    diagnoseProjectNavigation(restored).map(({ code }) => code),
    ['page-target'],
  )
  assert.equal(restored.products[1].sku, 'DEMO-2')
  assert.equal(restored.products[1].slug, 'sample-2')
  assert.equal(card.props.catalogProductId, restored.products[1].id)
  assert.equal(destination.pages.length, 2)
  assert.equal(source.pages[1].nodes[2].props.searchTarget, 'table')
})

test('older projects preserve the visual layers and discard backend configuration', () => {
  const saved = readFileSync(new URL('./fixtures/tasks-scaffold.json', import.meta.url), 'utf8')
  const source = JSON.parse(saved)
  const imported = readProjectJson(saved)

  assert.equal(imported.discardedBackend, true)
  assert.deepEqual(
    imported.project.pages.map(({ id }) => id),
    source.pages.map(({ id }) => id),
  )
  assert.equal(findLayoutNode(imported.project.pages[0].nodes, 'task-list')?.node.type, 'container')
  assert.equal(JSON.parse(serializeProject(imported.project)).application, undefined)
  assert.deepEqual(parseProjectJson(serializeProject(imported.project)), imported.project)
})

test('project JSON imports standalone layouts and defaults omitted project collections', () => {
  const standalone = parse({
    version: 1,
    nodes: [{ id: 'title', type: 'heading', props: { text: 'Welcome' } }],
  })
  assert.equal(standalone.version, 2)
  assert.equal(standalone.homePageId, 'home')
  assert.equal(standalone.pages[0].nodes[0].props.text, 'Welcome')

  const current = parse({
    ...project,
    theme: 'extra field',
    homePageId: ' home ',
    pages: [{ ...page, id: ' home ', name: ' Home ' }],
  })
  assert.equal(current.pages[0].id, ' home ')
  assert.equal(current.pages[0].name, 'Home')
  assert.deepEqual(current.products, [])
  assert.deepEqual(current.sharedSections, [])
  assert.deepEqual(current.reusableComponents, [])
})

test('project JSON rejects malformed envelopes and page fields', () => {
  assert.equal(parseProjectJson('{'), undefined)

  const invalidProjects = [
    null,
    [],
    { ...project, version: 3 },
    { ...project, version: 1 },
    { ...project, pages: {} },
    { ...project, homePageId: 1 },
    { ...project, products: null },
    { ...project, reusableComponents: {} },
    { ...project, sharedSections: 'header' },
  ]

  const invalidPages = [
    null,
    { ...page, version: 2 },
    { ...page, id: ' ' },
    { ...page, name: ' ' },
    { ...page, name: 'a'.repeat(80) + ' ' },
    { ...page, slug: 'Not a slug' },
    { ...page, nodes: {} },
  ]

  for (const value of invalidProjects) assert.equal(parse(value), undefined)
  for (const value of invalidPages) {
    assert.equal(parse({ ...project, pages: [value] }), undefined)
  }
})

test('project JSON resolves shared references and rejects missing or duplicate identities', () => {
  const section = {
    id: 'shared-header',
    type: 'container',
    props: { text: 'Header' },
    children: [],
  }
  const reference = { sharedSectionId: section.id }
  const sharedProject = {
    ...project,
    sharedSections: [section],
    pages: [{ ...page, nodes: [reference] }],
  }

  const restored = parse(sharedProject)
  assert.equal(restored.pages[0].nodes[0], restored.sharedSections[0])
  assert.deepEqual(JSON.parse(serializeProject(restored)).pages[0].nodes, [reference])

  const missingShared = (sharedSectionId) =>
    parse({ ...sharedProject, pages: [{ ...page, nodes: [{ sharedSectionId }] }] })
  assert.equal(missingShared('missing'), undefined)
  assert.equal(missingShared(7), undefined)
  assert.equal(parse({ ...project, homePageId: 'missing' }), undefined)
  assert.equal(parse({ ...project, pages: [page, { ...page, slug: 'shop' }] }), undefined)
  assert.equal(parse({ ...project, pages: [page, { ...page, id: 'shop' }] }), undefined)

  const missingReusable = {
    id: 'title',
    type: 'heading',
    reusableComponentId: 'missing',
    props: { text: 'Welcome' },
  }
  assert.equal(parse({ ...project, pages: [{ ...page, nodes: [missingReusable] }] }), undefined)
})

test('shared sections restore reusable instances and keep overrides across a round trip', () => {
  const title = { id: 'main-title', type: 'heading', props: { text: 'Default title' } }
  const main = { id: 'main-body', type: 'container', props: { text: '' }, children: [title] }
  const component = { id: ' promo ', name: ' Promo ', root: main }
  const instance = {
    ...main,
    id: 'promo-instance',
    reusableComponentId: component.id,
    children: [
      {
        ...title,
        id: 'promo-title',
        props: { text: 'Custom title' },
        reusableOverrides: ['props.text', 'style.wide.fill'],
        style: { wide: { fill: '#123456' } },
      },
    ],
  }
  const section = { ...main, id: 'shared-banner', children: [instance] }
  const reference = { sharedSectionId: section.id }
  const saved = {
    ...project,
    reusableComponents: [component],
    sharedSections: [section],
    pages: [
      { ...page, nodes: [reference] },
      { ...page, id: 'shop', name: 'Shop', slug: 'shop', nodes: [reference] },
    ],
  }

  const restored = parse(saved)
  assert.equal(restored.reusableComponents[0].name, 'Promo')
  assert.equal(restored.reusableComponents[0].id, component.id)
  assert.equal(restored.reusableComponents[0].root.children[0].props.text, 'Default title')

  const reloaded = parseProjectJson(serializeProject(restored))
  const [banner] = reloaded.sharedSections
  for (const { nodes } of reloaded.pages) assert.equal(nodes[0], banner)
  const [linkedInstance] = banner.children
  const [linkedTitle] = linkedInstance.children
  assert.equal(linkedInstance.reusableLayerId, main.id)
  assert.equal(linkedTitle.reusableLayerId, title.id)
  assert.equal(linkedTitle.props.text, 'Custom title')
  assert.deepEqual(linkedTitle.reusableOverrides, ['props.text', 'style.wide.fill'])
  assert.deepEqual(linkedTitle.style.wide, { fill: '#123456' })
})

test('project JSON rejects invalid reusable definitions and shared section roots', () => {
  const title = { id: 'title', type: 'heading', props: { text: 'Title' } }
  const section = { id: 'header', type: 'container', props: { text: '' }, children: [title] }
  const component = { id: 'promo', name: 'Promo', root: section }

  const invalidDefinitions = [
    { ...component, id: ' ' },
    { ...component, name: 'x'.repeat(80) + ' ' },
    { ...component, root: undefined },
    { ...component, root: { ...title, props: { text: 'Title', size: 'unknown' } } },
    { ...component, root: { ...section, children: [{ ...title, reusableLayerId: 'main' }] } },
  ]
  for (const entry of invalidDefinitions) {
    assert.equal(parse({ ...project, reusableComponents: [entry] }), undefined)
  }
  assert.equal(parse({ ...project, reusableComponents: [component, component] }), undefined)

  const invalidSections = [
    [title],
    [section, section],
    [{ ...section, children: [title, title] }],
    [{ ...section, reusableComponentId: component.id }],
  ]
  for (const sharedSections of invalidSections) {
    assert.equal(parse({ ...project, reusableComponents: [component], sharedSections }), undefined)
  }
})

test('project imports reserve explicit product slugs and validate catalog links and uniqueness', () => {
  const mug = { ...newCatalogProduct('mug-1'), name: 'Glazed Mug' }
  const alternate = { ...mug, id: 'mug-2', slug: 'glazed-mug' }
  const third = { ...mug, id: 'mug-3' }
  const card = {
    id: 'card',
    type: 'container',
    props: { text: '', layout: 'product', catalogProductId: mug.id },
    children: [],
  }
  const withCard = { ...project, pages: [{ ...page, nodes: [card] }] }
  const restored = parse({ ...withCard, products: [mug, alternate, third] })
  assert.deepEqual(
    restored.products.map(({ slug }) => slug),
    ['glazed-mug-2', 'glazed-mug', 'glazed-mug-3'],
  )
  assert.equal(restored.pages[0].nodes[0].props.catalogProductId, mug.id)

  assert.equal(parse({ ...withCard, products: [alternate] }), undefined)
  assert.equal(parse({ ...project, products: [mug, mug] }), undefined)
  assert.equal(
    parse({ ...project, products: [alternate, { ...third, slug: alternate.slug }] }),
    undefined,
  )
  assert.equal(
    parse({
      ...project,
      products: [
        { ...mug, sku: 'MUG' },
        { ...alternate, sku: ' MUG ' },
      ],
    }),
    undefined,
  )
})

test('project import bounds encoded size, document count, layer count, and nesting', () => {
  assert.equal(parseProjectJson(' '.repeat(maxProjectImportBytes + 1)), undefined)
  const document = JSON.stringify(project)
  assert.equal(
    parseProjectJson(' '.repeat(maxProjectImportBytes - document.length) + document)?.version,
    2,
  )
  assert.equal(parse({ ...project, extra: 'é'.repeat(maxProjectImportBytes / 2) }), undefined)
  assert.equal(
    parse({
      ...project,
      pages: Array(101)
        .fill(page)
        .map((item, index) => ({ ...item, id: `p${index}`, slug: `p-${index}` })),
    }),
    undefined,
  )

  const deep = (depth) => {
    let node = { id: `layer-${depth}`, type: 'heading', props: { text: 'Leaf' } }
    for (let index = depth - 1; index >= 0; index -= 1)
      node = { id: `layer-${index}`, type: 'container', props: { text: '' }, children: [node] }
    return node
  }
  assert.equal(parse({ ...project, pages: [{ ...page, nodes: [deep(65)] }] }), undefined)

  const manyLayers = Array.from({ length: 20_001 }, (_, index) => ({
    id: `layer-${index}`,
    type: 'heading',
    props: { text: '' },
  }))
  assert.equal(parse({ ...project, pages: [{ ...page, nodes: manyLayers }] }), undefined)
})

test('project navigation diagnostics find populated broken references and preserve blank drafts', () => {
  const source = {
    id: 'source',
    type: 'button',
    props: {
      text: 'Go',
      action: {
        kind: 'page',
        target: 'missing-page',
        filter: { target: 'missing-filter', key: 'search', value: 'term' },
      },
    },
  }
  const sectionLink = {
    id: 'section-link',
    type: 'sectionLink',
    props: { text: 'Jump', sectionTarget: 'missing-anchor' },
  }
  const brokenBag = {
    id: 'bag-link',
    type: 'button',
    props: { text: 'Bag', action: { kind: 'openBag', target: 'missing-bag' } },
  }
  const brokenCheckout = {
    id: 'checkout-link',
    type: 'button',
    props: { text: 'Checkout', action: { kind: 'checkout', target: 'missing-checkout' } },
  }
  const blankDraft = {
    id: 'draft-link',
    type: 'button',
    props: { text: 'Draft', action: { kind: 'page', target: '' } },
  }
  const imported = parse({
    ...project,
    pages: [{ ...page, nodes: [source, sectionLink, brokenBag, brokenCheckout, blankDraft] }],
  })
  assert.ok(imported)
  const diagnostics = diagnoseProjectNavigation(imported)
  assert.deepEqual(
    diagnostics.map(({ code, layerId }) => [code, layerId]),
    [
      ['page-target', 'source'],
      ['filter-target', 'source'],
      ['section-target', 'section-link'],
      ['bag-target', 'bag-link'],
      ['checkout-target', 'checkout-link'],
    ],
  )
})

test('shared product envelopes validate bounded metadata, catalog, layer, and product identity', () => {
  const product = { ...newCatalogProduct('mug-1'), name: 'Glazed Mug', slug: 'glazed-mug' }
  const node = {
    id: 'mug-card',
    type: 'container',
    props: { text: '', layout: 'product', catalogProductId: product.id },
    children: [],
  }
  const envelope = { version: 1, product, node, brand: 'Studio' }
  assert.equal(readSharedProductEnvelope(envelope).node.id, node.id)
  assert.deepEqual(
    parseSharedProductJson(JSON.stringify(envelope)),
    readSharedProductEnvelope(envelope),
  )
  assert.equal(parseSharedProductJson('{'), undefined)
  assert.equal(
    parseSharedProductJson(JSON.stringify({ ...envelope, brand: 'x'.repeat(129) })),
    undefined,
  )
  assert.equal(readSharedProductEnvelope({ ...envelope, brand: 'x'.repeat(129) }), undefined)
  assert.equal(
    readSharedProductEnvelope({ ...envelope, node: { ...node, type: 'heading' } }),
    undefined,
  )
  assert.equal(
    readSharedProductEnvelope({
      ...envelope,
      node: { ...node, props: { ...node.props, catalogProductId: 'another-product' } },
    }),
    undefined,
  )
})
