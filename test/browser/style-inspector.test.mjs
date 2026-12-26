import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

async function importContainer(page, layout = 'row') {
  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'section',
        name: 'Feature section',
        type: 'container',
        props: { text: '', layout, gap: 16, padding: 20 },
        children: [{ id: 'copy', type: 'text', props: { text: 'Feature copy' } }],
        style: { base: { width: { unit: 'px', value: 300 } } },
      },
    ],
  })

  await page.goto('/')
  await importProject(page, project, 'style-inspector.json')
  await page.getByRole('button', { name: 'Layers', exact: true }).click()
  await page.locator('[data-layer-row="section"] > button[aria-pressed]').click()
  await page.getByRole('button', { name: 'Design', exact: true }).click()
}

test('container layout settings and responsive style overrides preserve base values and reset', async ({
  page,
}) => {
  await importContainer(page, 'carousel')

  const inspector = page.getByRole('region', { name: 'Properties', exact: true })

  await expect(inspector.getByText('Carousel', { exact: true })).toBeVisible()
  await inspector.getByText('Container settings', { exact: true }).click()

  await expect(inspector.getByLabel('Slides per view on Desktop')).toBeVisible()
  await expect(inspector.getByLabel('Autoplay')).toBeVisible()
  await expect(inspector.getByRole('combobox', { name: 'Surface' })).toBeVisible()
  await expect(inspector.getByRole('spinbutton', { name: 'Gap' })).toHaveValue('16')

  const width = inspector.locator('#layer-width')

  await expect(width).toHaveValue('300')

  const scope = inspector.getByRole('combobox', { name: 'Apply styles to' })

  await expect(scope).toBeVisible()
  await expect(scope).toHaveValue('base')

  const devices = page.getByRole('group', { name: 'Device viewport' })
  await scope.selectOption('mobile')

  await expect(devices.getByRole('button', { name: 'Mobile' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await scope.selectOption('wide')

  await expect(devices.getByRole('button', { name: 'Desktop' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  const reset = inspector.getByRole('button', { name: 'Reset all', exact: true })

  await expect(reset).toBeHidden()
  await expect(width).toHaveValue('300')

  await width.fill('420')
  await width.dispatchEvent('change')

  await expect(reset).toBeVisible()
  await expect(width).toHaveValue('420')

  await scope.selectOption('base')

  await expect(width).toHaveValue('300')

  await scope.selectOption('wide')
  await reset.click()

  await expect(reset).toBeHidden()
  await expect(width).toHaveValue('300')

  const css = inspector.getByRole('textbox', { name: 'CSS declarations' })

  await expect(css).toBeHidden()

  await inspector.getByText('Custom CSS', { exact: true }).click()

  await expect(css).toBeVisible()
})

test('mobile overrides show the all-sizes values and reset one property at a time', async ({
  page,
}) => {
  await importContainer(page)

  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await inspector.getByRole('combobox', { name: 'Apply styles to' }).selectOption('mobile')
  const width = inspector.locator('#layer-width')
  const margin = inspector.getByRole('spinbutton', { name: 'Margin on all sides' })
  await width.fill('240')
  await width.press('Tab')
  await margin.fill('8')
  await margin.press('Tab')

  const overrides = inspector.getByRole('region', { name: 'Mobile overrides' })

  await expect(overrides).toBeVisible({ timeout: 1500 })
  await expect(overrides).toContainText('240 px')
  await expect(overrides).toContainText('All sizes 300 px')
  await expect(overrides).toContainText('All sizes Default')

  await overrides.getByRole('button', { name: 'Reset width' }).press('Enter')

  await expect(width).toHaveValue('300')
  await expect(margin).toHaveValue('8')
  await expect(overrides.getByRole('button', { name: 'Reset width' })).toBeHidden()

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(width).toHaveValue('240')
  await expect(overrides.getByRole('button', { name: 'Reset width' })).toBeVisible()
})

test('motion keeps base timing when a responsive override is changed and reset', async ({
  page,
}) => {
  await importContainer(page)

  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await inspector.getByText('Motion', { exact: true }).click()
  const preset = inspector.getByRole('combobox', { name: 'Preview animation' })
  const duration = inspector.getByRole('spinbutton', { name: 'Duration' })
  await preset.selectOption('rise')
  await duration.fill('700')
  await duration.dispatchEvent('change')
  await duration.fill('99')
  await duration.dispatchEvent('change')

  await expect(duration).toHaveValue('700')

  await inspector.getByRole('combobox', { name: 'Apply styles to' }).selectOption('wide')
  await preset.selectOption('')

  await expect(duration).toHaveCount(0)
  await expect(inspector.getByRole('button', { name: 'Reset all', exact: true })).toBeVisible()

  await inspector.getByRole('button', { name: 'Reset all', exact: true }).click()

  await expect(preset).toHaveValue('rise')
  await expect(duration).toHaveValue('700')
})
