import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { createProject } from '@ui-builder/project-preset'
import { duplicateLayoutNode } from '@ui-builder/core/layout'
import { createReusableInstance } from '@ui-builder/core/reusableComponents'
import { registerExportAdapters } from '@ui-builder/codegen'
import { createHtmlAdapter } from '@ui-builder/export-web-html'
import { createVueAdapter } from '@ui-builder/export-web-vue'
import { exportEditorProject, headingProject, webResources } from '../fixtures/web-export.mjs'

test('HTML and Vue separate generated styles from custom CSS through the public API', async () => {
  const adapters = registerExportAdapters([
    createHtmlAdapter(webResources),
    createVueAdapter(webResources),
  ])

  const html = await exportEditorProject(headingProject, adapters.get('html'))
  const vue = await exportEditorProject(headingProject, adapters.get('vue'))

  assert.match(html.files['index.html'], /Hello world/)
  assert.match(vue.files['src/pages/HomePage.vue'], /Hello world/)

  assert.match(html.files['assets/custom.css'], /custom CSS/i)
  assert.match(html.files['index.html'], /assets\/site\.css[\s\S]*assets\/custom\.css/)

  assert.equal(vue.files['src/site.css'], undefined)
  assert.ok(vue.files['src/styles/site.css'])
  assert.match(vue.files['src/styles/custom.css'], /custom CSS/i)
  assert.match(vue.files['src/main.ts'], /\.\/styles\/site\.css[\s\S]*\.\/styles\/custom\.css/)

  for (const [format, output] of [
    ['html', html],
    ['vue', vue],
  ]) {
    const template = new URL(
      `../../packages/export-web-${format}/templates/README.md`,
      import.meta.url,
    )

    assert.equal(output.files['README.md'], await readFile(template, 'utf8'))
  }

  assert.ok(!Object.keys(html.files).some((file) => file.startsWith('assets/runtime/')))
  assert.ok(!Object.keys(vue.files).some((file) => file.startsWith('src/runtime/')))
  assert.equal(vue.files['src/data/products.ts'], undefined)

  assert.deepEqual(html.notices, [])
  assert.deepEqual(vue.notices, [])
})

test('shared navigation uses one named, typed component for both active link states', async () => {
  const nav = {
    id: 'nav',
    type: 'container',
    name: 'Navigasi utama',
    props: { text: '', landmark: 'nav', layout: 'inline' },
    children: [
      {
        id: 'home',
        type: 'button',
        props: { text: 'Home', action: { kind: 'page', target: 'home' } },
      },
      {
        id: 'shop',
        type: 'button',
        props: { text: 'Shop', action: { kind: 'page', target: 'shop' } },
      },
    ],
  }

  const store = createProject({ version: 1, nodes: [nav] })
  store.pages.push({ id: 'shop', name: 'Shop', slug: 'shop', version: 1, nodes: [nav] })
  store.sharedSections.push(nav)

  const { files } = await exportEditorProject(store, createVueAdapter(webResources))

  assert.deepEqual(
    Object.keys(files).filter((file) => file.startsWith('src/components/')),
    ['src/components/Navigation.vue'],
  )
  assert.match(files['src/components/Navigation.vue'], /defineProps</)
  assert.match(files['src/components/Navigation.vue'], /activePath\??:.*string/)
  assert.match(
    files['src/pages/ShopPage.vue'],
    /import Navigation from "\.\.\/components\/Navigation\.vue"/,
  )
  assert.match(files['src/pages/ShopPage.vue'], /<Navigation/)
  assert.doesNotMatch(files['src/pages/ShopPage.vue'], /values=|const overrides/)

  const html = (await exportEditorProject(store, createHtmlAdapter(webResources))).files

  assert.equal(html['assets/components.js'].match(/<nav\b/g)?.length, 1)
  assert.match(html['assets/components.js'], /href="page-shop\.html"/)
  assert.match(html['assets/components.js'], /attribute\("aria-current"/)
  assert.match(html['page-shop.html'], /data-export-component="Navigation"/)
  assert.match(html['page-shop.html'], /data-export-props="[^"]*page/)
})

test('reusable component files use the saved name rather than the root or instance name', async () => {
  const component = {
    id: 'promo',
    name: "Promo d'été",
    root: {
      id: 'root',
      name: 'Original heading layer',
      type: 'heading',
      props: { text: 'Summer' },
    },
  }

  const instance = createReusableInstance(component, () => 'copy')
  instance.name = 'Customized heading'
  const fixture = createProject({ version: 1, nodes: [instance] })
  fixture.reusableComponents.push(component)
  const { files } = await exportEditorProject(fixture, createVueAdapter(webResources))

  assert.deepEqual(
    Object.keys(files).filter((file) => file.startsWith('src/components/')),
    ['src/components/PromoDEte.vue'],
  )
  assert.match(
    files['src/pages/HomePage.vue'],
    /import PromoDEte from "\.\.\/components\/PromoDEte\.vue"/,
  )

  const html = (await exportEditorProject(fixture, createHtmlAdapter(webResources))).files

  assert.match(html['index.html'], /data-export-component="PromoDEte"/)
  assert.match(html['assets/components.js'], /Summer/)
})

test('one exported component keeps the different layouts of a shared item', async () => {
  const card = {
    id: 'product-card',
    name: 'Product card',
    root: {
      id: 'title',
      type: 'heading',
      props: { text: 'Wide card', headingLevel: 'h2' },
    },
  }

  const wide = createReusableInstance(card, () => 'wide')
  const compact = createReusableInstance(card, () => 'compact')
  compact.props.headingLevel = 'h3'
  compact.props.text = 'Compact card'
  const project = createProject({ version: 1, nodes: [wide, compact] })
  project.reusableComponents.push(card)

  const { files: vue } = await exportEditorProject(project, createVueAdapter(webResources))

  assert.deepEqual(
    Object.keys(vue).filter((file) => file.startsWith('src/components/')),
    ['src/components/ProductCard.vue'],
  )
  assert.match(vue['src/components/ProductCard.vue'], /<h2\b[\s\S]*<h3\b/)
  assert.match(vue['src/pages/HomePage.vue'], /<ProductCard[\s\S]*<ProductCard :variant="1"/)

  const { files: html } = await exportEditorProject(project, createHtmlAdapter(webResources))

  assert.doesNotMatch(html['index.html'], /<h2\b|<h3\b/)
  assert.match(html['index.html'], /data-export-component="ProductCard"/)
  assert.match(html['assets/components.js'], /<h2\b[\s\S]*<h3\b/)
  assert.ok(!Object.keys(html).some((file) => file.startsWith('components/')))
})

test('the Vue export shares actual copies and keeps unrelated same-named layers separate', async () => {
  const fixture = createProject({
    version: 1,
    nodes: [
      { id: 'first', name: 'Section Title', type: 'heading', props: { text: 'First' } },
      { id: 'second', name: 'Section Title', type: 'heading', props: { text: 'Unrelated' } },
    ],
  })

  const copy = duplicateLayoutNode(fixture.pages[0].nodes, 'first', () => 'copied')
  copy.props.text = "Shipping & Returns: {{ 'guide' }} <details>"
  const { files } = await exportEditorProject(fixture, createVueAdapter(webResources))

  assert.deepEqual(
    Object.keys(files).filter((file) => file.startsWith('src/components/')),
    ['src/components/SectionTitle.vue'],
  )
  assert.match(files['src/components/SectionTitle.vue'], /title\?: string/)
  assert.equal(files['src/pages/HomePage.vue'].match(/<SectionTitle\b/g)?.length, 2)
  assert.match(files['src/pages/HomePage.vue'], /Unrelated<\/h3>/)
  assert.doesNotMatch(files['src/pages/HomePage.vue'], /<details>|\{\{/)
  assert.match(files['src/pages/HomePage.vue'], /\\u0026.*\\u007b/)
})

test('unused library images are omitted from both web exports', async () => {
  const project = createProject({
    version: 1,
    nodes: [{ id: 'used', type: 'image', props: { text: 'Used', imageSource: '/used.png' } }],
  })
  project.reusableComponents.push({
    id: 'unused-component',
    name: 'Unused image',
    root: { id: 'unused', type: 'image', props: { text: 'Unused', imageSource: '/unused.png' } },
  })

  for (const adapter of [createHtmlAdapter(webResources), createVueAdapter(webResources)]) {
    const loaded = []

    const { files } = await exportEditorProject(project, adapter, {
      async loadImage(source) {
        loaded.push(source)

        return Uint8Array.of(1)
      },
    })

    assert.deepEqual(loaded, ['/used.png'])
    assert.ok(Object.keys(files).some((file) => file.endsWith('-used.png')))
    assert.ok(!Object.keys(files).some((file) => file.endsWith('-unused.png')))
  }
})
