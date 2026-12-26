import { expect, test } from '../helpers/browser-coverage.mjs'

test('ranked lists insert from the Library and remain readable in a mobile preview', async ({
  page,
}) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Ranked list')
  const add = library.getByRole('button', { name: 'Add Ranked list' })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const rankings = canvas.locator('[data-component="rankedList"]')
  await add.press('Enter')
  await add.press('Enter')

  await expect(rankings).toHaveCount(2)
  expect(
    new Set(await rankings.evaluateAll((nodes) => nodes.map((node) => node.dataset.nodeId))).size,
  ).toBe(2)

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(rankings).toHaveCount(1)

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const ranking = preview.getByRole('figure', { name: /Top products/ })

  await expect(ranking.getByRole('listitem')).toHaveCount(3)
  await expect(ranking.getByText('Canvas tote')).toBeVisible()
  expect(await ranking.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
})
