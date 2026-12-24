import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { createBlock } from '@ui-builder/project-preset/library'
import { createProject } from '@ui-builder/project-preset'
import { createHtmlAdapter } from '@ui-builder/export-web-html'
import { createVueAdapter } from '@ui-builder/export-web-vue'
import { exportEditorProject, webResources } from '../fixtures/web-export.mjs'

test('the Store dashboard starter exports the AdminCN layout and license', async () => {
  let nextId = 0
  const dashboard = createBlock('storeDashboard', () => `admin-layer-${++nextId}`)
  const project = createProject({ version: 1, nodes: [dashboard] })

  assert.equal(dashboard.props.dashboardTheme, 'admin')
  assert.equal(dashboard.children[1].children[2].props.layout, 'dashboardInsights')

  const resources = {
    ...webResources,
    async loadCharts() {
      return { script: '// Chart fixture', license: 'Chart license', notice: 'Chart notice' }
    },
  }

  const license = await readFile(
    new URL('../../public/licenses/admincn-free-MIT.txt', import.meta.url),
    'utf8',
  )

  assert.match(license, /Copyright \(c\) 2026 shadcn\/studio/)

  for (const [adapter, page] of [
    [createHtmlAdapter(resources), 'index.html'],
    [createVueAdapter(resources), 'src/pages/HomePage.vue'],
  ]) {
    const { files } = await exportEditorProject(project, adapter)

    assert.match(files[page], /data-dashboard-theme="admin"/)
    assert.match(files[page], /Sample recent orders/)
    assert.match(files[page], /Channel performance/)
    assert.equal(files['licenses/admincn-free-MIT.txt'], license)
  }
})

test('static dashboard exports preserve ranked items and omit nonpositive results', async () => {
  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'insights',
        type: 'container',
        props: { text: '', layout: 'dashboardInsights' },
        children: [
          { id: 'label', type: 'metricValue', props: { text: '$10.00', metricCurrency: 'USD' } },
          {
            id: 'ranking',
            type: 'rankedList',
            props: {
              text: 'Top products',
              dataRows: 'Canvas tote | 4\nOut of stock | 0',
              rankingUnit: 'units',
            },
          },
        ],
      },
    ],
  })

  for (const [adapter, page] of [
    [createHtmlAdapter(webResources), 'index.html'],
    [createVueAdapter(webResources), 'src/pages/HomePage.vue'],
  ]) {
    const exported = await exportEditorProject(project, adapter)

    assert.match(exported.files[page], /layout-dashboardInsights/)
    assert.match(exported.files[page], /ranked-report-value/)
    assert.match(exported.files[page], /Canvas tote/)
    assert.doesNotMatch(exported.files[page], /Out of stock/)
    assert.match(exported.files[page], /\$10\.00/)
  }
})
