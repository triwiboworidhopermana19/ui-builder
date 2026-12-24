import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readBlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { readContainerStyle } from '@ui-builder/project-preset/containerStyle'
import { parseLayoutJson, validateLayout } from '@ui-builder/project-preset/layout'
import { readButtonAction } from '@ui-builder/project-preset/pageActions'

test('component props apply registry defaults and validate component-specific settings', () => {
  const heading = readBlockProps('heading', { text: 'Title', size: undefined, unknown: true })
  assert.equal(heading.size, 'medium')
  assert.equal(heading.align, 'left')
  assert.equal(Object.hasOwn(heading, 'unknown'), false)
  assert.equal(readBlockProps('heading', { text: 'Title', size: 'huge' }), undefined)

  const image = readBlockProps('image', { text: '', imageSource: ' /library/photo.webp ' })
  assert.equal(image.imageSource, '/library/photo.webp')
  assert.equal(
    readBlockProps('image', { text: '', imageSource: '//example.com/photo.webp' }),
    undefined,
  )
  assert.equal(readBlockProps('storeSearch', { text: '', searchDelay: 2000 }).searchDelay, 2000)
  assert.equal(readBlockProps('storeSearch', { text: '', searchDelay: 10.5 }), undefined)
  assert.equal(
    Object.hasOwn(readBlockProps('chart', { text: '', bareData: undefined }), 'bareData'),
    false,
  )
  assert.deepEqual(
    readBlockProps('button', { text: 'Shop', action: { kind: 'page', target: ' shop ' } }).action,
    { kind: 'page', target: 'shop' },
  )
})

test('layout validation restores saved layers and enforces identity and child rules', () => {
  const bag = { id: 'bag', type: 'storeBag', props: { text: 'Bag' } }
  const container = {
    id: 'root',
    type: 'container',
    props: { text: '' },
    children: [bag],
    reusableOverrides: ['props.text', 'style.wide.fill', 'style.mobile.rowGap', 'props.text'],
  }
  const validate = (...nodes) => validateLayout({ version: 1, nodes }, false)
  const [root] = validate(container).nodes

  assert.deepEqual(root.reusableOverrides, ['props.text', 'style.wide.fill', 'style.mobile.rowGap'])
  assert.equal(root.children[0].type, 'button')
  assert.deepEqual(root.children[0].props.action, { kind: 'openBag' })
  assert.equal(validate(container, bag), undefined)
  assert.equal(validate({ ...container, children: undefined }), undefined)
  assert.equal(validate({ ...bag, children: [] }), undefined)
  assert.equal(validate({ ...container, reusableOverrides: ['style.phone.fill'] }), undefined)
  assert.equal(validate({ ...bag, props: [] }), undefined)
})

test('layout JSON rejects invalid text and restores valid nodes', () => {
  const bag = { id: 'bag', type: 'storeBag', props: { text: 'Bag' } }
  const document = { version: 1, nodes: [bag] }
  assert.equal(parseLayoutJson('{'), undefined)
  assert.equal(parseLayoutJson(JSON.stringify({ ...document, nodes: [bag, bag] })), undefined)
  assert.deepEqual(parseLayoutJson(JSON.stringify(document)), validateLayout(document))
})

test('feature container styles preserve dashboard defaults and validate catalog sizing', () => {
  const dashboard = readContainerStyle({ layout: 'dashboard', dashboardTheme: 'aurora' })
  assert.equal(dashboard.dashboardTheme, 'aurora')
  assert.equal(dashboard.dashboardBackground, null)
  assert.equal(dashboard.dashboardDrawerBlur, 16)
  assert.equal(readContainerStyle({ layout: 'dashboard', dashboardDrawerBlur: 1.5 }), undefined)
  assert.equal(readContainerStyle({ layout: 'catalog', catalogColumns: 2 }), undefined)
  assert.equal(readContainerStyle({ layout: 'inline' }).inlineOverflow, 'wrap')
})

test('button action schemas preserve destinations and reject invalid targets', () => {
  assert.deepEqual(readButtonAction({ kind: 'back', target: 7 }), { kind: 'back' })
  assert.deepEqual(readButtonAction({ kind: 'openBag', target: '' }), { kind: 'openBag' })
  assert.deepEqual(readButtonAction({ kind: 'checkout', target: ' checkout ' }), {
    kind: 'checkout',
    target: 'checkout',
  })
  assert.deepEqual(readButtonAction({ kind: 'section', target: ' featured-items ' }), {
    kind: 'section',
    target: 'featured-items',
  })
  assert.deepEqual(readButtonAction({ kind: 'url', target: ' https://example.com ' }), {
    kind: 'url',
    target: 'https://example.com',
  })
  assert.deepEqual(readButtonAction({ kind: 'page', target: '' }), { kind: 'page', target: '' })
  assert.deepEqual(
    readButtonAction({ kind: 'page', target: 'products', activeOn: [' add-product '] }),
    {
      kind: 'page',
      target: 'products',
      activeOn: ['add-product'],
    },
  )

  const invalidActions = [
    { kind: 'openBag', target: ' ' },
    { kind: 'checkout', target: 'a'.repeat(128) + ' ' },
    { kind: 'section', target: '#featured-items' },
    // eslint-disable-next-line no-script-url -- Verify that the action parser rejects script URLs.
    { kind: 'url', target: 'javascript:void(0)' },
    { kind: 'url', target: 'https://user@example.com/' },
    { kind: 'page' },
    { kind: 'page', target: 'products', activeOn: [' '] },
    { kind: 'unknown', target: '' },
  ]
  for (const action of invalidActions) {
    assert.equal(readButtonAction(action), undefined)
    assert.equal(readBlockProps('button', { text: 'Open', action }), undefined)
  }
})
