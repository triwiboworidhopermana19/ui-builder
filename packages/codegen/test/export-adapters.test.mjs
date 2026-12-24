import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createProject } from '@ui-builder/core'
import {
  exportAdapterApiVersion,
  exportProject,
  prepareExportModel,
  registerExportAdapters,
  renderTemplate,
} from '@ui-builder/codegen'

const headingProject = createProject({
  version: 1,
  nodes: [{ id: 'hero', name: 'Hero', type: 'heading', props: { text: 'Hello world' } }],
})

test('the adapter API accepts an independent target with a serializable model', async () => {
  const adapter = {
    id: 'page-list',
    apiVersion: exportAdapterApiVersion,
    label: 'Page list',
    detail: 'Plain-text page titles.',
    generate({ model }) {
      const decoded = JSON.parse(JSON.stringify(model))

      assert.equal(decoded.version, 1)
      assert.equal(decoded.home.nodes[0].name, 'Hero')
      assert.equal(decoded.home.nodes[0].id, 'hero')
      assert.equal(Object.hasOwn(decoded.home, 'extension'), false)

      return { files: { 'pages.txt': model.pages.map(({ title }) => title).join('\n') } }
    },
  }

  const adapters = registerExportAdapters([adapter])
  const { files } = await exportProject(headingProject, adapters.get(adapter.id))

  assert.deepEqual(files, { 'pages.txt': 'Home' })

  assert.throws(() => registerExportAdapters([adapter, adapter]), /Duplicate export adapter ID/)
  assert.throws(
    () => registerExportAdapters([{ ...adapter, apiVersion: 2 }]),
    /Unsupported export adapter API version/,
  )
})

test('the public adapter boundary rejects malformed manifests, generators, outputs, and notices', async () => {
  const adapter = {
    id: 'custom',
    apiVersion: exportAdapterApiVersion,
    label: 'Custom',
    detail: '',
    generate: () => ({ files: { 'readme.txt': 'ok' } }),
  }

  const invalidManifests = [
    { ...adapter, label: undefined },
    { ...adapter, detail: 42 },
    { ...adapter, generate: undefined },
  ]

  for (const manifest of invalidManifests) {
    assert.throws(() => registerExportAdapters([manifest]), /Invalid export adapter/)
  }

  await assert.rejects(
    exportProject(headingProject, { ...adapter, generate: null }),
    /Invalid export adapter/,
  )

  const invalidOutputs = [
    null,
    {},
    { files: [] },
    { files: { 'readme.txt': 4 } },
    { files: { 'readme.txt': {} } },
    { files: { 'readme.txt': 'ok' }, notices: {} },
    { files: { 'readme.txt': 'ok' }, notices: [{ page: 'Home', layer: 'Title', message: 1 }] },
  ]

  for (const output of invalidOutputs) {
    await assert.rejects(
      exportProject(headingProject, { ...adapter, generate: () => output }),
      /Invalid export adapter output/,
    )
  }
})

test('adapter outputs preserve binary files and valid external manifests and notices', async () => {
  const binary = Uint8Array.of(0, 255, 10)

  const adapter = {
    id: 'external-archive',
    apiVersion: exportAdapterApiVersion,
    label: 'External archive',
    detail: '',
    generate: () => ({
      files: { 'assets/payload.bin': binary },
      notices: [{ page: 'Home', layer: 'Archive', message: 'Generated externally.' }],
    }),
  }

  const { files, notices } = await exportProject(headingProject, adapter)

  assert.equal(files['assets/payload.bin'], binary)
  assert.deepEqual(notices, [{ page: 'Home', layer: 'Archive', message: 'Generated externally.' }])
})

test('export templates substitute fields once and report missing placeholders', () => {
  const rendered = renderTemplate('{{title}}: {{title}}', { title: '{{other}}' })

  assert.equal(rendered, '{{other}}: {{other}}')

  assert.throws(() => renderTemplate('{{title}}', {}), /Missing export template field: title/)
})

test('export refuses invalid projects and unsafe archive paths', async () => {
  const adapter = {
    id: 'custom',
    apiVersion: exportAdapterApiVersion,
    label: 'Custom',
    detail: '',
    generate: () => ({ files: { 'assets/readme.txt': 'text' } }),
  }

  const unsafePaths = [
    '../outside.txt',
    './outside.txt',
    'assets/../outside.txt',
    '/absolute.txt',
    'assets//readme.txt',
    'assets\\readme.txt',
    'assets/readme.',
    'assets/readme ',
    'assets/COM1/readme.txt',
    'assets/CON.txt',
    'assets/readme:stream',
  ]

  for (const path of unsafePaths) {
    await assert.rejects(
      exportProject(headingProject, {
        ...adapter,
        generate: () => ({ files: { [path]: 'text' } }),
      }),
      /Unsafe export path/,
      path,
    )
  }

  const conflictingPaths = [
    ['Name.txt', 'name.txt'],
    ['café.txt', 'cafe\u0301.txt'],
    ['Assets/Readme.txt', 'assets/readme.TXT/child.bin'],
    ['assets/a', 'ASSETS/A/child.bin'],
  ]

  for (const [first, second] of conflictingPaths) {
    await assert.rejects(
      exportProject(headingProject, {
        ...adapter,
        generate: () => ({ files: { [first]: 'one', [second]: 'two' } }),
      }),
      /Conflicting export path/,
    )
  }

  const invalidProject = {
    ...headingProject,
    pages: [{ ...headingProject.pages[0], slug: '../outside' }],
  }

  await assert.rejects(exportProject(invalidProject, adapter), /Invalid project/)
})

test('bundling reports unavailable images and only calls the loader for local sources', async () => {
  const imageSources = ['https://example.test/photo.webp', '/missing.webp', '/hero@2x.webp']

  const layout = createProject({
    version: 1,
    nodes: imageSources.map((imageSource, index) => ({
      id: `image-${index}`,
      type: 'image',
      props: { text: 'Photo', imageSource },
    })),
  })

  const requested = []
  const image = Uint8Array.of(1, 2, 3)

  const result = await prepareExportModel(layout, {
    async loadImage(source) {
      requested.push(source)

      if (source === '/missing.webp') {
        throw new Error('Image unavailable')
      }

      return image
    },
  })

  assert.deepEqual(requested, ['/missing.webp', '/hero@2x.webp'])

  assert.deepEqual(result.assets, { 'assets/3-hero-2x.webp': image })
  assert.deepEqual(result.model.assets, { '/hero@2x.webp': 'assets/3-hero-2x.webp' })

  assert.deepEqual(
    result.notices.map(({ message }) => message),
    [
      'This image uses an external URL and needs network access.',
      'Could not bundle /missing.webp.',
    ],
  )
})
