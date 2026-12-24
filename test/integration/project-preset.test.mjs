import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { parseProjectJson, serializeProject } from '@ui-builder/project-preset'
import { blockTemplates, createBlock } from '@ui-builder/project-preset/library'

test('every template in the preset Library creates a block', () => {
  let nextId = 0

  for (const key of Object.keys(blockTemplates)) {
    assert.ok(
      createBlock(key, () => `layer-${++nextId}`),
      key,
    )
  }
})

test('the preset reader round-trips Pasar Sela with its catalog', async () => {
  const saved = await readFile(
    new URL('../../public/examples/pasar-sela.json', import.meta.url),
    'utf8',
  )

  const project = parseProjectJson(saved)

  assert.ok(project)
  assert.equal(project.theme, 'pasar-sela')
  assert.ok(project.products.length)
  assert.deepEqual(parseProjectJson(serializeProject(project)), project)
})
