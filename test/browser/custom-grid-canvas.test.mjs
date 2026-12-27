import { createProject } from '@ui-builder/project-preset'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { importProject } from '../helpers/project-files.mjs'

const labels = ['Deals', 'Audio', 'Clothing', 'Travel', 'Home']

function categoryProject() {
  return createProject({
    version: 1,
    nodes: [
      {
        id: 'mobile-categories',
        type: 'container',
        name: 'Mobile category shortcuts',
        props: { text: '', layout: 'inline', landmark: 'nav', padding: 4, gap: 8 },
        style: {
          base: { customCss: 'display: none' },
          mobile: {
            customCss:
              'display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); align-items: stretch; gap: clamp(2px, calc((100vw - 320px) / 20 + 2px), 5px); padding-block: 5px 4px; margin-inline: clamp(2px, calc((100vw - 320px) / 7), 10px)',
          },
        },
        children: labels.map((text, index) => ({
          id: 'category-' + index,
          type: 'button',
          props: { text },
          style: { base: { customCss: 'width: 100%; min-width: 0; min-height: 72px' } },
        })),
      },
    ],
  })
}

async function expectOneEqualRow(tiles) {
  await expect(tiles).toHaveCount(5)

  const boxes = await tiles.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, top, width } = element.getBoundingClientRect()
      return { left, top, width }
    }),
  )

  expect(boxes[0].width).toBeGreaterThan(40)
  for (const [index, box] of boxes.entries()) {
    expect(box.top - boxes[0].top).toBeCloseTo(0, 0)
    expect(box.width).toBeCloseTo(boxes[0].width, 0)

    if (index > 0) {
      const previous = boxes[index - 1]
      expect(box.left).toBeGreaterThan(previous.left + previous.width)
    }
  }

  return boxes
}

test('responsive custom grid tracks lay out editable tiles like Website Preview', async ({
  page,
}) => {
  await page.goto('/')
  await importProject(page, categoryProject())

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const container = canvas.locator('[data-node-id="mobile-categories"]')
  const nav = container.locator('nav')
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  await expect(nav).toBeHidden()
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await expect(nav).toBeVisible()

  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Website preview"]')
  const previewBoxes = await expectOneEqualRow(preview.locator('nav.layout-inline > .export-layer'))
  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()

  const canvasTiles = nav.locator('[data-node-id^="category-"]')
  const canvasBoxes = await expectOneEqualRow(canvasTiles)
  for (const [index, box] of canvasBoxes.entries()) {
    expect(box.left - canvasBoxes[0].left).toBeCloseTo(
      previewBoxes[index].left - previewBoxes[0].left,
      0,
    )
    expect(box.width).toBeCloseTo(previewBoxes[index].width, 0)
  }

  await nav.click({ position: { x: 4, y: 2 } })
  const selectContainer = container.getByRole('button', {
    name: 'Select Container at position 1',
    exact: true,
  })
  await expect(selectContainer).toHaveAttribute('aria-pressed', 'true')

  const second = nav.locator('[data-node-id="category-1"]')
  await second.click({ position: { x: 16, y: 54 }, timeout: 5_000 })
  const move = second.getByRole('button', {
    name: 'Move Button at position 2 in container up',
    exact: true,
  })
  await expect(move).toBeEnabled()
  await move.click({ timeout: 5_000 })
  await expect(canvasTiles.first()).toHaveAttribute('data-node-id', 'category-1')
  await expect(
    second.getByRole('button', { name: 'Move Button at position 1 in container up', exact: true }),
  ).toBeFocused()
  await expectOneEqualRow(canvasTiles)
})
