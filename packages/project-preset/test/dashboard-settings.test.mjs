import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readBlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { readContainerStyle } from '@ui-builder/project-preset/containerStyle'

test('dashboard ranking and currency settings survive document validation', () => {
  const ranking = readBlockProps('rankedList', {
    text: 'Top products',
    dataRows: 'Canvas tote | 2',
    rankingUnit: ' units ',
  })
  assert.equal(ranking.dataRows, 'Canvas tote | 2')
  assert.equal(ranking.rankingUnit, 'units')
  assert.equal(
    readBlockProps('chart', { text: 'Sales', chartCurrency: ' usd ' }).chartCurrency,
    'USD',
  )
  assert.equal(readBlockProps('metricValue', { text: '$10', metricCurrency: 'US' }), undefined)
  assert.equal(readContainerStyle({ layout: 'dashboardInsights' }).layout, 'dashboardInsights')
})
