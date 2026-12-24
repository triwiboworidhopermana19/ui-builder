import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

const slideTitles = ['First slide', 'Second slide', 'Third slide', 'Fourth slide']

async function importCarousel(page, columns) {
  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'carousel',
        name: 'Featured slides',
        type: 'container',
        props: { text: 'Featured slides', layout: 'carousel', carouselColumns: columns },
        children: slideTitles.map((title, index) => ({
          id: `slide-${index + 1}`,
          name: title,
          type: 'text',
          props: { text: title },
        })),
      },
    ],
  })

  await page.goto('/')
  await importProject(page, project, 'carousel.json')
}

test('single-slide editor keeps the selected slide in view when it moves', async ({ page }) => {
  await importCarousel(page, 1)
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const slideStatus = canvas.getByRole('status')
  const nextSlide = canvas.getByRole('button', { name: 'Next slide' })

  await expect(slideStatus).toHaveText('Slide 1 of 4')

  await nextSlide.click()

  await expect(slideStatus).toHaveText('Slide 2 of 4')

  const secondSlide = canvas.locator('[data-node-id="slide-2"]')
  await secondSlide.hover()
  await secondSlide.getByRole('button', { name: 'Select Text at position 2 in container' }).click()
  await secondSlide
    .getByRole('button', { name: 'Move Text at position 2 in container up' })
    .press('Enter')

  await expect(slideStatus).toHaveText('Slide 1 of 4')
  await expect(
    secondSlide.getByRole('button', { name: 'Select Text at position 1 in container' }),
  ).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const track = preview.getByRole('region', { name: 'Featured slides' })

  await expect(track.getByText('Second slide', { exact: true })).toBeVisible()

  await preview.getByRole('button', { name: 'Previous slide' }).click()

  await expect(track.getByText('Fourth slide', { exact: true })).toBeVisible()

  await preview.getByRole('button', { name: 'Next slide' }).press('ArrowRight')

  await expect(track.getByText('Second slide', { exact: true })).toBeVisible()

  await preview.getByRole('button', { name: 'Next slide' }).click()

  await expect(track.getByText('First slide', { exact: true })).toBeVisible()
})

test('multi-slide editor supports dragging and Undo, then preview honors desktop and mobile bounds', async ({
  page,
}) => {
  await importCarousel(page, 3)
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const children = canvas.locator('[data-parent-id="carousel"] > [data-node-id]')
  const order = () => children.evaluateAll((slides) => slides.map((slide) => slide.dataset.nodeId))
  const originalOrder = ['slide-1', 'slide-2', 'slide-3', 'slide-4']

  await expect.poll(order).toEqual(originalOrder)

  const slideStatus = canvas.getByRole('status')

  await expect(slideStatus).toHaveText('Slides 1–3 of 4')

  await canvas.getByRole('button', { name: 'Next slide' }).click()

  await expect(slideStatus).toHaveText('Slides 2–4 of 4')
  await expect(children.last()).toBeInViewport({ ratio: 0.9 })

  await canvas.getByRole('button', { name: 'Previous slide' }).click()

  await expect(slideStatus).toHaveText('Slides 1–3 of 4')
  await expect(children.first()).toBeInViewport({ ratio: 0.9 })

  const firstSlide = children.first()

  const drop = await firstSlide.evaluate((slide) => {
    const bounds = slide.getBoundingClientRect()

    return { clientX: bounds.left + bounds.width / 4, clientY: bounds.top + bounds.height / 2 }
  })

  const grip = canvas.locator('[data-drag-node="slide-2"]')

  const dataTransfer = await grip.evaluateHandle(
    (element) => new element.ownerDocument.defaultView.DataTransfer(),
  )
  await grip.dispatchEvent('dragstart', { dataTransfer })
  await firstSlide.dispatchEvent('dragover', { dataTransfer, ...drop })
  await firstSlide.dispatchEvent('drop', { dataTransfer, ...drop })

  await expect.poll(order).toEqual(['slide-2', 'slide-1', 'slide-3', 'slide-4'])

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect.poll(order).toEqual(originalOrder)

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const track = preview.getByRole('region', { name: 'Featured slides' })
  const nextSlide = preview.getByRole('button', { name: 'Next slide' })
  const previousSlide = preview.getByRole('button', { name: 'Previous slide' })
  const inactiveSlides = track.locator(':scope > [inert]')

  await expect(previousSlide).toBeDisabled()
  await expect(inactiveSlides).toHaveText(['Fourth slide'])

  await nextSlide.click()

  await expect(nextSlide).toBeDisabled()
  await expect(inactiveSlides).toHaveText(['First slide'])
  await expect(track.getByText('Fourth slide', { exact: true })).toBeInViewport({ ratio: 0.9 })

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await preview.getByRole('button', { name: 'Go to page 4 of 4' }).click()

  await expect(nextSlide).toBeDisabled()
  await expect(inactiveSlides).toHaveText(['First slide', 'Second slide', 'Third slide'])
  await expect(track.getByText('Fourth slide', { exact: true })).toBeInViewport({ ratio: 0.9 })
})
