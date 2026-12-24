import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createProject, parseProjectJson, serializeProject } from '@ui-builder/core'
import { prepareExportModel } from '@ui-builder/codegen'

test('host preparation can add a page with its own data, image, and notice', async () => {
  const project = createProject({
    version: 1,
    nodes: [{ id: 'guide', type: 'heading', props: { text: 'Guide' } }],
  })

  const image = Uint8Array.of(1, 2, 3)
  const notice = { page: 'Home', layer: 'Guide', message: 'Check the guide before publishing.' }

  const result = await prepareExportModel(project, {
    prepareProject(input, extensions) {
      const snapshot = parseProjectJson(serializeProject(input), extensions)

      return {
        project: snapshot,
        notices: [notice],
        derivePage(listing, layer) {
          if (layer.id !== 'guide') {
            return
          }

          return {
            page: {
              id: 'guide-detail',
              slug: 'guide/detail',
              title: layer.props.text,
              file: 'guide/detail.html',
              nodes: [],
              sharedIds: [],
              extension: { id: 'guide', data: { listing: listing.id } },
            },
            images: ['/guide.webp'],
          }
        },
      }
    },
    async loadImage(source) {
      assert.equal(source, '/guide.webp')

      return image
    },
  })

  assert.deepEqual(
    result.model.pages.map(({ slug }) => slug),
    ['home', 'guide/detail'],
  )
  assert.deepEqual(result.model.pages[1].extension, { id: 'guide', data: { listing: 'home' } })
  assert.deepEqual(result.assets, { 'assets/1-guide.webp': image })
  assert.deepEqual(result.notices, [notice])

  const unprepared = await prepareExportModel(project)

  assert.equal(unprepared.model.pages.length, 1)

  await assert.rejects(
    prepareExportModel(project, { prepareProject: () => undefined }),
    /Invalid project/,
  )
})
