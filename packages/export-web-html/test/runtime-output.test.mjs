import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportProject } from '@ui-builder/codegen'
import { classicRuntimeAssets } from '@ui-builder/export-web-shared/vue-runtime'
import { createHtmlAdapter } from '@ui-builder/export-web-html'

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

test('HTML links only the runtime features used by each page', async () => {
  const { files: html } = await exportProject(site, createHtmlAdapter(resources))
  const contactScripts = [
    ...html['page-contact.html'].matchAll(/<script defer src="([^"]+)"/g),
  ].map(([, file]) => file)

  assert.doesNotMatch(html['index.html'], /<script/)
  assert.deepEqual(contactScripts, [
    'assets/runtime/core.js',
    'assets/runtime/contact-form.js',
    'assets/runtime/boot.js',
  ])
  assert.equal(html['assets/runtime/shopping-bag.js'], undefined)
})
