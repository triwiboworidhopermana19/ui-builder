import assert from 'node:assert/strict'
import { test } from 'node:test'
import { prepareExportModel } from '@ui-builder/codegen'
import { prepareWebExport } from '@ui-builder/export-web-shared'

function createProject(layout) {
  return {
    version: 2,
    homePageId: 'home',
    pages: [{ id: 'home', name: 'Home', slug: 'home', ...layout }],
  }
}

const headingProject = createProject({
  version: 1,
  nodes: [{ id: 'hero', name: 'Hero', type: 'heading', props: { text: 'Hello world' } }],
})

const iconProject = createProject({
  version: 1,
  nodes: [{ id: 'icon-button', type: 'button', props: { text: 'Search', buttonIcon: 'search' } }],
})

const target = {
  publicPrefix: '',
  checkout: {},
  siteStyles: 'assets/site.css',
  layoutStyles: 'assets/layout.css',
  pageRuntime: 'assets/runtime.js',
}

const goodRuntime = { styles: 'body{}', interactions: 'bundled runtime' }

test('web resource loaders are validated and support bundled scripts and binary assets', async () => {
  const input = await prepareExportModel(headingProject)

  const result = await prepareWebExport(
    { ...input, assets: { 'assets/pixel.bin': Uint8Array.of(0, 1) } },
    target,
    { loadRuntime: async () => goodRuntime },
  )

  const finished = await result.finish({ 'index.html': '<html></html>' })

  assert.equal(result.interactions, 'bundled runtime')
  assert.deepEqual(finished.files['assets/pixel.bin'], Uint8Array.of(0, 1))

  const invalidRuntimeResults = [
    null,
    { styles: 1, interactions: 'runtime' },
    { styles: '', interactions: { core: '', invalid: 'x' } },
  ]

  for (const loaderResult of invalidRuntimeResults) {
    await assert.rejects(
      prepareWebExport({ ...input, assets: {} }, target, {
        loadRuntime: async () => loaderResult,
      }),
      /Invalid web export resource/,
    )
  }

  const chartPage = {
    ...input.model.home,
    nodes: [{ id: 'chart', type: 'chart', props: { text: 'Sales' } }],
  }

  const chartInput = { ...input, model: { ...input.model, home: chartPage, pages: [chartPage] } }

  await assert.rejects(async () => {
    const web = await prepareWebExport(chartInput, target, {
      loadRuntime: async () => goodRuntime,
      loadCharts: async () => ({ script: 1, license: '', notice: '' }),
    })

    web.renderer.render(chartInput.model.home)
    await web.finish({})
  }, /Invalid web export resource/)

  const iconInput = await prepareExportModel(iconProject)

  await assert.rejects(
    prepareWebExport(iconInput, target, {
      loadRuntime: async () => goodRuntime,
      loadIcons: async () => ({ sprite: 3, license: '' }),
    }),
    /Invalid web export resource/,
  )
})

test('exported Lucide icons retain allowed geometry and fill attributes', async () => {
  const input = await prepareExportModel(iconProject)
  const sprite = `
    <symbol id="camera"><g /></symbol>
    <symbol id="search">
      <path d="M 0,0 L 1,1" fill="currentColor" baretoken stroke="blue" />
      <circle cx="8" cy="8" r="2?" fill="blue" />
    </symbol>
  `
  const { renderer } = await prepareWebExport(input, target, {
    loadRuntime: async () => goodRuntime,
    loadIcons: async () => ({ sprite, license: 'ISC' }),
  })

  assert.deepEqual(renderer.icon('search')?.children, [
    { tag: 'path', attrs: { d: 'M 0,0 L 1,1', fill: 'currentColor' }, children: [] },
    { tag: 'circle', attrs: { cx: '8', cy: '8' }, children: [] },
  ])
  assert.equal(renderer.icon('camera'), undefined)
})
