import { strFromU8 } from 'fflate'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { downloadWebExport } from '../helpers/project-files.mjs'

test('a blank page starts with blocks in a single workspace', async ({ page }) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')

  await expect(library.getByRole('button', { name: 'Blocks', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('combobox', { name: 'Editor mode' })).toHaveCount(0)
  await library.getByRole('button', { name: 'Add Hero section', exact: true }).click()
  await expect(properties.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const sectionContent = properties.getByText('Section content', { exact: true })
  const body = properties.locator('.workspace-inspector-body')
  const bodyWidth = await body.evaluate((element) => element.clientWidth)
  expect((await sectionContent.boundingBox()).width).toBeCloseTo(bodyWidth, 0)
  await expect(properties.getByRole('heading', { name: 'Spacing', exact: true })).toHaveCount(0)

  await sectionContent.click()
  await properties.getByRole('button', { name: 'Headline', exact: true }).click()
  await properties.getByRole('textbox', { name: 'Text', exact: true }).fill('Fern Studio')
  await expect(canvas.getByRole('heading', { name: 'Fern Studio' })).toBeVisible()

  await properties.getByRole('button', { name: 'Back to section' }).click()
  await properties.getByText('Section content', { exact: true }).click()
  await properties.getByRole('button', { name: 'Call to action', exact: true }).click()
  await properties.getByRole('button', { name: 'Actions', exact: true }).click()
  await properties.getByRole('combobox', { name: 'On press', exact: true }).selectOption('url')
  const destination = properties.getByRole('textbox', { name: 'Destination URL' })
  await destination.fill('https://example.com/contact')
  await destination.press('Tab')

  const archive = await downloadWebExport(page, /HTML website/)
  const html = strFromU8(archive['index.html'])
  expect(html).toContain('Fern Studio')
  expect(html).toContain('href="https://example.com/contact"')
})

test('section content lets you edit a photo and its alt text', async ({ page }) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  const spotlight = library.getByRole('button', { name: 'Add Photo spotlight', exact: true })
  await expect(library.locator('.workspace-block-preview img')).toHaveCount(0)
  await expect(spotlight.locator('.thumb-image')).toBeVisible()
  await spotlight.click()

  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  await properties.getByText('Section content', { exact: true }).click()
  await properties.getByRole('button', { name: 'Coastal trail photo' }).click()
  await properties.getByRole('textbox', { name: 'Alt text', exact: true }).fill('Fern garden')
  const source = properties.getByRole('textbox', { name: 'Image URL', exact: true })
  await source.fill('/library/marketplace/dune-throw.webp')
  await source.press('Tab')

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  await expect(canvas.getByRole('img', { name: 'Fern garden' })).toHaveAttribute(
    'src',
    '/library/marketplace/dune-throw.webp',
  )
})

test('spacing is edited in Design and preserves responsive overrides', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Add Hero section', exact: true }).click()
  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const content = properties.getByRole('button', { name: 'Content', exact: true })
  const design = properties.getByRole('button', { name: 'Design', exact: true })
  const margin = properties.getByRole('spinbutton', { name: 'Margin on all sides' })
  const padding = properties.getByRole('spinbutton', { name: 'Content padding', exact: true })
  const gap = properties.getByRole('spinbutton', { name: 'Gap', exact: true })
  const scope = properties.getByRole('combobox', { name: 'Apply styles to' })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const section = canvas.locator('[data-component="container"]')
  const contents = canvas.getByRole('list', { name: 'Container contents' })

  await expect(margin).toHaveCount(0)
  await expect(gap).toHaveCount(0)
  await design.click()
  await properties.getByText('Container settings', { exact: true }).click()
  await expect(padding).toHaveValue('24')
  await margin.fill('16')
  await margin.press('Tab')
  await padding.fill('32')
  await padding.press('Tab')
  await gap.fill('0')
  await gap.press('Tab')
  await expect(section).toHaveCSS('margin-top', '16px')
  await expect(contents).toHaveCSS('padding-top', '32px')
  await expect(contents).toHaveCSS('gap', '0px')

  await expect(margin).toHaveValue('16')
  await expect(padding).toHaveValue('32')
  await expect(gap).toHaveValue('0')
  await scope.selectOption('mobile')
  await margin.fill('7')
  await margin.press('Tab')

  await scope.selectOption('base')
  await expect(margin).toHaveValue('16')
  await margin.fill('20')
  await margin.press('Tab')
  await expect(section).toHaveCSS('margin-top', '7px')
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  await expect(section).toHaveCSS('margin-top', '20px')

  await content.click()
  await properties.getByText('Section content', { exact: true }).click()
  await properties.getByRole('button', { name: 'Headline', exact: true }).click()
  const headingPadding = properties.getByRole('spinbutton', { name: 'Padding on all sides' })
  await expect(headingPadding).toHaveCount(0)
  await design.click()
  await headingPadding.fill('8')
  await headingPadding.press('Tab')
  await expect(canvas.locator('[data-component="heading"] .block-preview')).toHaveCSS(
    'padding-top',
    '8px',
  )
})
