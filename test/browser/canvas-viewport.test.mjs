import { expect, test } from '../helpers/browser-coverage.mjs'

test('canvas zoom, keyboard pan, fit and focus work together', async ({ page }) => {
  await page.goto('/')
  const canvas = page.getByRole('region', { name: 'Canvas', exact: true })
  const zoom = canvas.getByRole('status', { name: 'Canvas zoom' })
  const fit = canvas.getByRole('button', { name: 'Fit canvas' })
  const frame = canvas.locator('.workspace-canvas-frame')

  await expect(fit).toHaveAttribute('aria-pressed', 'true')

  const fitZoom = await zoom.innerText()

  await canvas.getByRole('button', { name: 'Zoom in', exact: true }).click()

  await expect(zoom).not.toHaveText(fitZoom)
  await expect(fit).toHaveAttribute('aria-pressed', 'false')

  await fit.click()

  await expect(zoom).toHaveText(fitZoom)

  const roamButton = canvas.getByRole('button', { name: 'Free roam', exact: true })
  await roamButton.press('Enter')
  const surface = canvas.getByRole('region', { name: 'Free roam canvas' })

  await expect(surface).toBeFocused()

  const frameLeft = async () => Math.round((await frame.boundingBox()).x)
  const initialLeft = await frameLeft()
  await surface.press('ArrowRight')

  await expect.poll(frameLeft).toBe(initialLeft - 40)
  await expect(zoom).toHaveText(fitZoom)

  await surface.press('0')

  await expect(fit).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(frameLeft).toBe(initialLeft)

  await surface.press('Escape')

  await expect(surface).toBeHidden()
  await expect(roamButton).toBeFocused()
})
