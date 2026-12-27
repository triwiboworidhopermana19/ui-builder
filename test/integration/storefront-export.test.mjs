import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { createProject } from '@ui-builder/project-preset'
import { createBlock } from '@ui-builder/project-preset/library'
import { createHtmlAdapter } from '@ui-builder/export-web-html'
import { createVueAdapter } from '@ui-builder/export-web-vue'
import { exportEditorProject, webResources } from '../fixtures/web-export.mjs'

const pasarSela = JSON.parse(
  await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url), 'utf8'),
)

test('Vue routes generated catalog products through one page with a named catalog contract', async () => {
  const { files } = await exportEditorProject(pasarSela, createVueAdapter(webResources))

  assert.deepEqual(
    Object.keys(files).filter((file) => file.startsWith('src/pages/product/')),
    ['src/pages/product/ProductPage.vue'],
  )
  assert.ok(files['src/pages/ShopPage.vue'])
  assert.match(files['src/routes.ts'], /"product\/sela-sling".*getProduct\("sela-sling"\)/)
  assert.equal(files['src/routes.ts'].match(/import .* from '\.\/pages\/product\//g)?.length, 1)
  assert.match(files['src/pages/product/ProductPage.vue'], /defineProps<\{ product: Product \}>/)
  assert.doesNotMatch(files['src/pages/product/ProductPage.vue'], /src2\?|text2\?|dataSkuPrice\?/)
  assert.match(files['src/data/products.ts'], /"sela-sling": \{[\s\S]*"name": "Saku Sling Pack"/)
  assert.match(files['src/data/products.ts'], /"minorUnits": 2200/)
  assert.match(files['src/data/products.ts'], /"description": "Tas selempang ringan/)
  assert.match(files['src/data/product-contract.ts'], /interface Product\b/)
  assert.match(files['src/components/ProductDescription.vue'], /<template>[\s\S]*<p\b/)
  assert.match(files['src/components/ProductPurchaseAction.vue'], /<button\b/)
  assert.match(files['src/components/ProductShareDialog.vue'], /<dialog\b/)
  assert.match(
    files['src/pages/product/ProductPage.vue'],
    /<ProductDescription :text="product\.description"\s*\/\s*>/,
  )
  assert.equal(files['src/data/product-presentation.ts'], undefined)
  assert.doesNotMatch(files['src/pages/product/ProductPage.vue'], /<component\b|renderFragment/)
  assert.doesNotMatch(files['src/routes.ts'], /productViews|layout:/)
  assert.ok(files['src/runtime/shopping-bag.ts'])
  assert.ok(files['src/runtime/skeleton-loading.ts'])
  assert.ok(!Object.keys(files).some((path) => /^src\/runtime\/.*\.js$/.test(path)))
})

test('HTML catalog products share an editable page and a local catalog script', async () => {
  const { files } = await exportEditorProject(pasarSela, createHtmlAdapter(webResources))

  assert.ok(files['serve.json'], 'Include configuration for serving the extracted HTML export')
  const serveConfig = JSON.parse(files['serve.json'])
  assert.equal(serveConfig.cleanUrls, false)
  assert.deepEqual(serveConfig.rewrites, [{ source: '/', destination: '/index.html' }])
  assert.deepEqual(
    Object.keys(files).filter((path) => /^product.*\.html$/.test(path)),
    ['product.html'],
  )
  assert.match(files['index.html'], /product\.html\?slug=sela-sling/)
  assert.match(files['product.html'], /<template id="product-page-template">/)
  assert.match(
    files['product.html'],
    /assets\/products\.js[\s\S]*assets\/runtime\/product-page\.js/,
  )
  assert.match(files['assets/products.js'], /"name": "Pagi Tumbler 500 ml"/)
  assert.match(files['assets/products.js'], /"description": "Gelas minum berinsulasi/)
  assert.doesNotMatch(files['assets/products.js'], /<article\b|"layout":/)
})

test('HTML and Vue product exports trim, deduplicate, and sort review topics', async () => {
  let id = 0
  const createId = () => `review-layer-${++id}`
  const card = createBlock('productCard', createId)
  const details = card.children.find(
    (node) => node.type === 'container' && node.props.layout === 'productDetails',
  )

  for (const reviewTopic of ['care', 'Design', 'Quality', ' Design ', ' ']) {
    details.children.push({
      id: createId(),
      type: 'productReview',
      props: { text: 'A helpful review', reviewRating: '5', reviewTopic },
    })
  }

  const project = createProject({ version: 1, nodes: [card] })
  const html = await exportEditorProject(project, createHtmlAdapter(webResources))
  const vue = await exportEditorProject(project, createVueAdapter(webResources))

  for (const markup of [
    html.files['product.html'],
    vue.files['src/components/ProductReviews.vue'],
  ]) {
    const topicFilter = /<select\b[^>]*\bdata-review-topic=""[^>]*>([\s\S]*?)<\/select>/.exec(
      markup,
    )
    assert.ok(topicFilter)
    assert.deepEqual(
      [...topicFilter[1].matchAll(/<option value="([^"]*)">/g)].map(([, topic]) => topic),
      ['', 'Design', 'Quality', 'care'],
    )
  }
})

test('Vue retains a custom product detail layout alongside the shared description', async () => {
  let id = 0
  const createId = () => `detail-layer-${++id}`

  const cards = Array.from({ length: 3 }, (_, index) => {
    const card = createBlock('productCard', createId)

    const title = card.children.find(
      (node) => node.type === 'container' && node.props.layout === 'inline',
    )
    title.children.find((node) => node.type === 'heading').props.text = `Product ${index + 1}`
    const details = card.children.find(
      (node) => node.type === 'container' && node.props.layout === 'productDetails',
    )
    details.children.find((node) => node.type === 'text').props.text = `Description ${index + 1}`

    return { card, details }
  })
  cards[1].details.children.push({
    id: createId(),
    type: 'heading',
    props: { text: 'Care instructions' },
  })
  const fixture = createProject({ version: 1, nodes: cards.map(({ card }) => card) })
  const { files } = await exportEditorProject(fixture, createVueAdapter(webResources))

  assert.match(files['src/routes.ts'], /getProduct\("product-2"\), layout: 1/)
  assert.doesNotMatch(files['src/routes.ts'], /getProduct\("product-[13]"\), layout:/)
  assert.match(files['src/components/ProductDetails.vue'], /Care instructions/)
  assert.match(files['src/pages/product/ProductPage.vue'], /<ProductDetails\s*\/>/)
  assert.match(files['src/data/products.ts'], /"description": "Description 3"/)
})

test('the storefront header preset keeps its two rows editable and exports the location control', async () => {
  let id = 0
  const header = createBlock('storefrontHeader', () => `header-layer-${++id}`)
  const [primary, secondary] = header.children

  assert.equal(primary.props.layout, 'storeHeaderRow')
  assert.deepEqual(
    primary.children.map(({ type }) => type),
    ['container', 'storeSearch', 'button', 'button'],
  )
  assert.equal(secondary.props.landmark, 'nav')
  assert.deepEqual(
    secondary.children.map(({ type }) => type),
    ['deliveryLocation', 'container', 'catalogCategory', 'catalogCategory'],
  )
  assert.equal(secondary.children[1].props.layout, 'disclosure')

  const project = createProject({ version: 1, nodes: [header] })
  const html = await exportEditorProject(project, createHtmlAdapter(webResources))
  const vue = await exportEditorProject(project, createVueAdapter(webResources))

  for (const markup of [
    html.files['index.html'],
    Object.values(vue.files)
      .filter((file) => typeof file === 'string')
      .join('\n'),
  ]) {
    assert.match(markup, /data-delivery-location[\s\S]*aria-haspopup="dialog"/)
    assert.match(markup, /data-location-editor/)
  }
  assert.ok(vue.files['src/runtime/shopping-bag.ts'])
})
