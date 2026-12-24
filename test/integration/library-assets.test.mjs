import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

async function editorFixture(t, namespaces) {
  const root = await mkdtemp(join(tmpdir(), 'ui-builder-library-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const packages = Object.keys(namespaces)
  await mkdir(join(root, 'scripts'))
  await cp(
    new URL('../../scripts/publish-library-assets.mjs', import.meta.url),
    join(root, 'scripts', 'publish-library-assets.mjs'),
  )
  await writeFile(
    join(root, 'package.json'),
    JSON.stringify({ dependencies: Object.fromEntries(packages.map((name) => [name, '1.0.0'])) }),
  )

  for (const [name, namespace] of Object.entries(namespaces)) {
    const pkg = join(root, 'node_modules', name)
    const library = join(pkg, 'assets', 'library')
    await mkdir(join(library, namespace, 'images'), { recursive: true })
    await writeFile(
      join(pkg, 'package.json'),
      JSON.stringify({ name, exports: { './library-assets': './assets/library/assets.json' } }),
    )
    await writeFile(join(library, 'assets.json'), JSON.stringify({ directories: [namespace] }))
    await writeFile(join(library, namespace, 'images', 'cover.svg'), '<svg />')
  }

  await mkdir(join(root, 'public', 'library'), { recursive: true })
  await writeFile(join(root, 'public', 'library', 'editor.svg'), '<svg id="editor" />')

  return root
}

function publish(root) {
  return spawnSync(process.execPath, [join(root, 'scripts', 'publish-library-assets.mjs')], {
    encoding: 'utf8',
  })
}

test('installed packages publish nested Library assets without changing editor assets', async (t) => {
  const root = await editorFixture(t, { 'example-template': 'example', 'shop-template': 'shop' })
  const result = publish(root)

  assert.equal(result.status, 0, result.stderr)

  const library = join(root, 'public', 'library')

  assert.equal(await readFile(join(library, 'example', 'images', 'cover.svg'), 'utf8'), '<svg />')
  assert.equal(await readFile(join(library, 'shop', 'images', 'cover.svg'), 'utf8'), '<svg />')
  assert.equal(await readFile(join(library, 'editor.svg'), 'utf8'), '<svg id="editor" />')
})

test('packages cannot claim the same public Library namespace', async (t) => {
  const root = await editorFixture(t, { 'shop-template': 'shop', 'example-template': 'shop' })
  const result = publish(root)

  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /shop.*example-template.*shop-template/)
})
