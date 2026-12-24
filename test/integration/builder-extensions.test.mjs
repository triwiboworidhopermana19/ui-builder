import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as core from '@ui-builder/core'
import { exportProject } from '@ui-builder/codegen'
import { createHtmlAdapter } from '@ui-builder/export-web-html'
import { createVueAdapter } from '@ui-builder/export-web-vue'
import { webResources } from '../fixtures/web-export.mjs'

const componentKey = 'service-desk/notice'

const extension = {
  id: 'service-desk',
  apiVersion: 1,
  components: {
    notice: {
      category: 'Service Desk',
      label: 'Service notice',
      fields: [
        { key: 'text', control: 'text', label: 'Notice', section: 'Content', defaultValue: '' },
        {
          key: 'showLabel',
          control: 'toggle',
          label: 'Show label',
          section: 'Appearance',
          defaultValue: false,
        },
        {
          key: 'illustration',
          control: 'image-source',
          label: 'Illustration',
          section: 'Content',
          defaultValue: '',
        },
      ],
    },
  },
}

function notice(props = {}, id = 'notice') {
  return { id, type: componentKey, props: { text: 'Status <urgent>', ...props } }
}

test('extension registration is explicit, versioned, and isolated per project reader', () => {
  const extensions = core.createExtensionRegistry([extension])

  assert.throws(
    () => core.createExtensionRegistry([extension, extension]),
    /Duplicate.*service-desk/,
  )
  assert.throws(
    () => core.createExtensionRegistry([{ ...extension, apiVersion: 2 }]),
    /Unsupported.*service-desk/,
  )

  const project = core.createProject({
    version: 1,
    nodes: [notice({ showLabel: true, unknown: 42 })],
  })
  project.reusableComponents.push({ id: 'saved', name: 'Saved notice', root: notice() })
  const saved = core.serializeProject(project)

  assert.equal(core.parseProjectJson(saved), undefined)
  assert.equal(core.parseProjectJson(saved, core.createExtensionRegistry([])), undefined)

  const restored = core.parseProjectJson(saved, extensions)

  assert.deepEqual(restored.pages[0].nodes[0].props, {
    text: 'Status <urgent>',
    showLabel: true,
    illustration: '',
  })
  assert.equal(restored.reusableComponents[0].root.type, componentKey)
  assert.deepEqual(core.parseProjectJson(core.serializeProject(restored), extensions), restored)
  assert.equal(
    core.validateLayout({ version: 1, nodes: [notice({ showLabel: 'yes' })] }, true, extensions),
    undefined,
  )
})

test('one extension renderer supplies both web exports and only includes its used resources', async () => {
  const extensions = core.createExtensionRegistry([extension])

  const project = core.createProject({
    version: 1,
    nodes: [notice({ showLabel: true, illustration: '/service/notice.svg' })],
  })
  project.pages.push({ ...project.pages[0], id: 'about', slug: 'about', name: 'About', nodes: [] })
  const options = { extensions, loadImage: async () => Uint8Array.of(1, 2) }

  const resources = {
    ...webResources,
    extensions: {
      [componentKey]: {
        render({ props, element, asset }) {
          return element(
            'aside',
            { class: 'service-notice' },
            element('img', { src: asset(props.illustration), alt: '' }),
            element('p', {}, props.text),
          )
        },
        styles: '.service-notice { padding: 1rem; }',
        runtime: {
          html: '({ root }) => { root.dataset.noticeReady = "true" }',
          vue: `import type { RuntimeContext } from '../../extensions'
export default function mount({ root }: RuntimeContext) { root.dataset.noticeReady = 'true' }`,
        },
      },
      'service-desk/unused': {
        render() {
          throw new Error('Unused renderer was called')
        },
        styles: '.service-unused { color: red; }',
      },
    },
  }

  const html = (await exportProject(project, createHtmlAdapter(resources), options)).files
  const vue = (await exportProject(project, createVueAdapter(resources), options)).files

  assert.match(html['index.html'], /Status &lt;urgent&gt;/)
  assert.match(vue['src/pages/HomePage.vue'], /Status &lt;urgent&gt;/)
  assert.ok(html['assets/1-notice.svg'])
  assert.ok(vue['public/assets/1-notice.svg'])
  assert.match(html['assets/site.css'], /\.service-notice/)
  assert.doesNotMatch(vue['src/styles/site.css'], /\.service-unused/)
  assert.match(html['index.html'], /ext-service-desk\/notice\.js/)
  assert.doesNotMatch(html['page-about.html'], /ext-service-desk/)
  assert.match(vue['src/runtime/extensions/service-desk/notice.ts'], /export default function/)
  await assert.rejects(
    exportProject(project, createHtmlAdapter(webResources), options),
    /service-desk\/notice.*renderer/i,
  )
})
