import assert from 'node:assert/strict'
import test from 'node:test'
import { addDocumentationEditor } from '../../scripts/build-docs-editor.mjs'
import { addDocumentationPlaygrounds } from '../../scripts/build-docs-playground.mjs'

const inlineSourceMap = '\n//# sourceMappingURL=data:'

function editorChunk(files) {
  const path = Object.keys(files).find(
    (name) => name.startsWith('builder/assets/BuilderEditor-') && name.endsWith('.js'),
  )

  assert.ok(path, 'Expected the embedded Builder chunk')
  return files[path]
}

test('only coverage builds include source maps for the embedded Builder', async () => {
  const published = {}
  await addDocumentationEditor(published)
  assert.ok(!editorChunk(published).includes(inlineSourceMap))

  const instrumented = {}
  await addDocumentationEditor(instrumented, { coverage: true })
  const sourceMap = editorChunk(instrumented).split(inlineSourceMap)[1]
  assert.ok(sourceMap, 'Expected an inline source map for Chromium coverage')
  const encodedMap = sourceMap.slice(sourceMap.indexOf(',') + 1)
  const { sources } = JSON.parse(Buffer.from(encodedMap, 'base64').toString('utf8'))
  assert.ok(sources.some((path) => path.endsWith('/src/features/editor/BuilderEditor.vue')))
})

test('the documentation bundle supports prose links and rejects an export without guide pages', async () => {
  await assert.rejects(addDocumentationPlaygrounds({ 'index.html': '<h1>Example</h1>' }), {
    message: 'The technical documentation has no articles or live examples.',
  })

  const files = {
    'chapter.html': '<html><head></head><article data-anchor="docs-article"></article></html>',
    'plain.html': '<html><head></head><p>About this project</p></html>',
  }
  await addDocumentationPlaygrounds(files)

  assert.match(files['chapter.html'], /<script defer src="\.\/assets\/playground\.js\?v=/)
  assert.doesNotMatch(files['plain.html'], /playground\.js/)
})
