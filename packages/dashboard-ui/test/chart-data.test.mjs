import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ref } from 'vue'
import { selectAnalyticsChartRows } from '../src/charts/analytics-chart-model.ts'

test('a dashboard channel chart follows the active view and manual data stays independent', () => {
  const dashboard = {
    view: ref('Traffic'),
    channels: ref([['Email', { sessions: 12, orders: 0 }]]),
  }

  const trafficRows = selectAnalyticsChartRows('', 'channels', dashboard)

  assert.deepEqual(trafficRows, [{ label: 'Email', value: 12 }])

  dashboard.view.value = 'Orders'

  const orderRows = selectAnalyticsChartRows('', 'channels', dashboard)
  const manualRows = selectAnalyticsChartRows('May | 5', 'manual', dashboard)

  assert.deepEqual(orderRows, [{ label: 'Email', value: 0 }])
  assert.deepEqual(manualRows, [{ label: 'May', value: 5 }])
})
