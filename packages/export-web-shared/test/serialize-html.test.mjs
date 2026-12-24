import assert from 'node:assert/strict'
import { test } from 'node:test'
import { html } from '@ui-builder/export-web-shared'

test('HTML serialization escapes authored text and attributes', () => {
  const heading = {
    tag: 'h1',
    attrs: { title: 'New "local" products' },
    children: ['Ceramics & <textiles>'],
  }

  const markup = html(heading)

  assert.equal(
    markup,
    '<h1 title="New &quot;local&quot; products">Ceramics &amp; &lt;textiles&gt;</h1>',
  )
})

test('HTML serialization preserves the spacing around inline content', () => {
  const paragraph = {
    tag: 'p',
    attrs: {},
    children: ['Shop ', { tag: 'strong', attrs: {}, children: ['local'] }, ' today.'],
  }

  const markup = html(paragraph)

  assert.equal(markup, '<p>Shop <strong>local</strong> today.</p>')
})
