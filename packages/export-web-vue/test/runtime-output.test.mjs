import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportProject } from '@ui-builder/codegen'
import { classicRuntimeAssets } from '@ui-builder/export-web-shared/vue-runtime'
import { createVueAdapter } from '@ui-builder/export-web-vue'

const home = { id: 'home', name: 'Home', slug: 'home', version: 1, nodes: [] }

const contact = {
  id: 'contact',
  name: 'Contact',
  slug: 'contact',
  version: 1,
  nodes: [{ id: 'form', type: 'contactForm', props: { text: 'Contact us' } }],
}

const site = { version: 2, homePageId: home.id, pages: [home, contact] }

const resources = {
  loadRuntime: async () => ({ styles: '', interactions: classicRuntimeAssets }),
}

test('Vue emits TypeScript runtime modules for project features', async () => {
  const { files: vue } = await exportProject(site, createVueAdapter(resources))
  const runtimeFiles = Object.keys(vue)
    .filter((file) => file.startsWith('src/runtime/'))
    .sort()

  assert.deepEqual(runtimeFiles, [
    'src/runtime/contact-form.ts',
    'src/runtime/core.ts',
    'src/runtime/index.ts',
    'src/runtime/page.ts',
    'src/runtime/private/debounced-search.ts',
    'src/runtime/private/delegated-click.ts',
    'src/runtime/private/lifecycle.ts',
    'src/runtime/skeleton-loading.ts',
    'src/runtime/support.ts',
    'src/runtime/types.ts',
  ])

  assert.match(vue['src/runtime/index.ts'], /import mountContactForm from '\.\/contact-form\.ts'/)
  assert.match(vue['src/runtime/contact-form.ts'], /RuntimeContext/)

  assert.ok(vue['vite.config.ts'])
  assert.ok(vue['src/vendor/browser-support.js'])
  assert.equal(vue['src/vendor/reporting-support.js'], undefined)

  assert.doesNotMatch(vue['src/App.vue'], /globalThis/)
})
