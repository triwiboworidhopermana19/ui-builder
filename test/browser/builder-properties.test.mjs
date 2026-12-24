import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

async function importLayers(page, nodes) {
  const project = createProject({ version: 1, nodes })
  await page.goto('/')
  await importProject(page, project, 'inspector-project.json')
  await page.getByRole('button', { name: 'Layers', exact: true }).click()
}

function selectLayer(page, id) {
  return page.locator(`[data-layer-row="${id}"] > button[aria-pressed]`).click()
}

test('section targets and button-specific properties remain editable from both inspector views', async ({
  page,
}) => {
  await importLayers(page, [
    {
      id: 'bag',
      type: 'button',
      props: { text: 'Shopping bag', action: { kind: 'openBag' }, bagCounter: 'badge' },
    },
    {
      id: 'link',
      type: 'sectionLink',
      props: { text: 'Find information', sectionTarget: 'missing' },
    },
    {
      id: 'details',
      name: 'Product details',
      type: 'container',
      props: { text: '', sectionAnchor: 'details' },
      children: [
        {
          id: 'repeated-details',
          name: 'Repeated details',
          type: 'container',
          props: { text: '', sectionAnchor: 'details' },
          children: [],
        },
        {
          id: 'shipping',
          name: 'Shipping information',
          type: 'container',
          props: { text: '', sectionAnchor: 'shipping' },
          children: [],
        },
      ],
    },
  ])

  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await selectLayer(page, 'link')
  const sectionTarget = inspector.getByRole('combobox', { name: 'Target section' })

  await expect(sectionTarget).toHaveValue('missing')
  await expect(inspector.getByRole('spinbutton', { name: 'Font size' })).toBeHidden()

  await inspector.getByRole('button', { name: 'Design', exact: true }).click()

  await expect(inspector.getByRole('spinbutton', { name: 'Font size' })).toBeVisible()
  await expect(sectionTarget).toBeHidden()

  await inspector.getByRole('button', { name: 'Content', exact: true }).click()

  await expect(inspector.getByText('No section uses #missing.')).toBeVisible()

  await sectionTarget.selectOption('details')

  await expect(sectionTarget.locator('option[value="details"]')).toHaveText(
    'Product details · #details',
  )
  await expect(
    inspector.getByText('More than one section uses #details.', { exact: false }),
  ).toBeVisible()

  await sectionTarget.selectOption('shipping')

  await expect(
    inspector.getByText('More than one section uses #details.', { exact: false }),
  ).toBeHidden()

  await selectLayer(page, 'bag')
  await inspector.getByText('Component options', { exact: true }).click()

  await expect(inspector.getByRole('combobox', { name: 'Badge position' })).toBeVisible()

  await inspector.getByRole('button', { name: /^On press ·/ }).click()
  await inspector.getByRole('combobox', { name: 'On press' }).selectOption('section')

  await expect(sectionTarget.locator('option[value="details"]')).toHaveText(
    'Product details · #details',
  )

  await sectionTarget.selectOption('shipping')
  await selectLayer(page, 'link')

  await expect(sectionTarget).toHaveValue('shipping')
  await expect(inspector.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await selectLayer(page, 'bag')

  await expect(inspector.getByRole('button', { name: 'Actions', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(sectionTarget).toHaveValue('shipping')

  await inspector.getByRole('button', { name: 'Content', exact: true }).click()
  await inspector.getByText('Component options', { exact: true }).click()

  await expect(inspector.getByRole('combobox', { name: 'Bag counter' })).toHaveCount(0)
})

test('linked charts edit dashboard records while manual charts keep separate data', async ({
  page,
}) => {
  await importLayers(page, [
    {
      id: 'dashboard',
      type: 'container',
      props: {
        text: '',
        layout: 'dashboard',
        dashboardAccent: '#246346',
        dashboardRows: '2025-03-01 | Direct | 100 | 4',
      },
      children: [
        {
          id: 'panel',
          type: 'container',
          props: { text: '', layout: 'chartPanel' },
          children: [
            {
              id: 'chart',
              type: 'chart',
              props: {
                text: 'Trend',
                bareData: true,
                dashboardChart: 'trend',
                dataRows: 'March | 7\nApril | 12',
              },
            },
          ],
        },
        {
          id: 'channels',
          type: 'dataTable',
          props: { text: 'Channels', bareData: true, dashboardTable: 'channels' },
        },
      ],
    },
  ])

  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await selectLayer(page, 'chart')

  await expect(inspector.getByRole('textbox', { name: 'Accessible name' })).toHaveValue('Trend')
  await expect(inspector.getByRole('textbox', { name: 'Subtitle' })).toHaveCount(0)
  await expect(inspector.getByText(/This chart uses shared dashboard data/)).toBeVisible()

  await inspector.getByRole('button', { name: 'Edit analytics data' }).click()
  const analytics = page.getByRole('dialog', { name: 'Analytics data' })
  await analytics.getByLabel('Sessions, record 1').fill('125')
  await analytics.getByRole('button', { name: 'Save data' }).click()

  await selectLayer(page, 'channels')

  await expect(inspector.getByText(/This table uses shared dashboard data/)).toBeVisible()

  await inspector.getByRole('button', { name: 'Edit analytics data' }).click()

  await expect(analytics.getByLabel('Sessions, record 1')).toHaveValue('125')

  await analytics.getByRole('button', { name: 'Cancel' }).click()

  await selectLayer(page, 'chart')
  await inspector.getByRole('combobox', { name: 'Data source' }).selectOption('manual')

  await expect(inspector.getByRole('button', { name: 'Edit analytics data' })).toHaveCount(0)

  await inspector.getByRole('button', { name: 'Edit chart data' }).click()
  const chart = page.getByRole('dialog', { name: 'Chart data' })

  await expect(chart.getByLabel('Value, row 1')).toHaveValue('7')

  await chart.getByLabel('Value, row 1').fill('9')
  await chart.getByRole('button', { name: 'Save data' }).click()
  await inspector.getByRole('button', { name: 'Edit chart data' }).click()

  await expect(chart.getByLabel('Value, row 1')).toHaveValue('9')

  await chart.getByRole('button', { name: 'Cancel' }).click()

  const plot = page.frameLocator('iframe').getByRole('figure', { name: 'Trend' })

  await expect(plot.locator('svg')).toBeAttached()

  await inspector.getByText('Component options', { exact: true }).click()
  const kind = inspector.getByRole('combobox', { name: 'Chart type' })
  await kind.selectOption('donut')

  await expect(plot.locator('svg path[fill="#246346"]').first()).toBeAttached()

  await kind.selectOption('line')

  await expect(plot.locator('svg path[stroke="#246346"]').first()).toBeAttached()
})
