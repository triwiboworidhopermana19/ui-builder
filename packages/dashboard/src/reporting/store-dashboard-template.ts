import {
  analyticsPanelLayer,
  dashboardHeaderLayer,
  dashboardSidebarLayer,
  dashboardSummaryLayer,
  metricCardLayer,
} from './dashboard-layers.ts'
import type { BlockTemplate } from '@ui-builder/core/library'

const recentOrders = [
  'Order | Customer | Product | Total | Status',
  '#1048 | Robin Cruz | Moss Glaze Mug | $32.00 | Delivered',
  '#1047 | Jules Park | Woven Throw | $58.00 | Processing',
  '#1046 | Taylor Singh | Ashwood Tray | $44.00 | Shipped',
].join('\n')

export const legacyStoreDashboard: BlockTemplate = {
  label: 'Store dashboard',
  description:
    'Editable sidebar, breadcrumbs, KPIs, charts, and channel table with a shared theme.',
  root: {
    type: 'container',
    name: 'Store dashboard',
    props: { text: '', layout: 'dashboard', padding: 0, gap: 0 },
    children: [
      dashboardSidebarLayer('Fieldwork Market'),
      {
        type: 'container',
        name: 'Dashboard content',
        props: { text: '', gap: 19, padding: 22 },
        children: [
          { type: 'dashboardBreadcrumbs', name: 'Breadcrumbs', props: { text: 'Analytics' } },
          dashboardHeaderLayer('Store performance', 'Traffic, orders, and conversion by channel'),
          {
            type: 'container',
            name: 'Key metrics',
            props: {
              text: '',
              layout: 'dashboardCards',
              gap: 14,
              padding: 0,
            },
            children: [
              dashboardSummaryLayer(
                'Your store at a glance',
                'Track engagement and sales across your storefront.',
              ),
              metricCardLayer('Sessions KPI', {
                text: '0',
                description: 'Sessions',
                dashboardMetric: 'sessions',
              }),
              metricCardLayer('Orders KPI', {
                text: '0',
                description: 'Orders',
                dashboardMetric: 'orders',
              }),
            ],
          },
          {
            type: 'container',
            name: 'Charts',
            props: { text: '', layout: 'dashboardCards', gap: 14, padding: 0 },
            children: [
              analyticsPanelLayer('chart', 'Performance chart', {
                text: 'Performance over time',
                dashboardChart: 'trend',
                chartKind: 'line',
              }),
              analyticsPanelLayer('chart', 'Conversion chart', {
                text: 'Conversion rate',
                dashboardChart: 'conversion',
                chartKind: 'bar',
              }),
              analyticsPanelLayer('chart', 'Channel mix chart', {
                text: 'Channel mix',
                dashboardChart: 'channels',
                chartKind: 'donut',
              }),
            ],
          },
          analyticsPanelLayer('dataTable', 'Recent orders table', {
            text: 'Recent orders',
            description: 'Sample order activity',
            dataRows: recentOrders,
          }),
          analyticsPanelLayer('dataTable', 'Channel performance table', {
            text: 'Channel performance',
            dashboardTable: 'channels',
          }),
        ],
      },
    ],
  },
}

export const storeDashboard: BlockTemplate = {
  label: 'Store dashboard',
  description:
    'Editable ecommerce admin with a sidebar, KPIs, charts, and order and channel tables.',
  root: {
    type: 'container',
    name: 'Store dashboard',
    props: { text: '', layout: 'dashboard', dashboardTheme: 'admin', padding: 0, gap: 0 },
    children: [
      dashboardSidebarLayer('Fieldwork Market'),
      {
        type: 'container',
        name: 'Dashboard content',
        props: { text: '', gap: 24, padding: 24 },
        children: [
          {
            type: 'container',
            name: 'Dashboard navigation and header',
            props: { text: '', gap: 8, padding: 0 },
            children: [
              { type: 'dashboardBreadcrumbs', name: 'Breadcrumbs', props: { text: 'Store' } },
              dashboardHeaderLayer('Store overview', 'Sessions, orders, and conversion by channel'),
            ],
          },
          {
            type: 'container',
            name: 'Key metrics',
            props: { text: '', layout: 'dashboardCards', gap: 24, padding: 0 },
            children: [
              metricCardLayer('Sessions KPI', {
                text: '0',
                description: 'Sessions',
                dashboardMetric: 'sessions',
              }),
              metricCardLayer('Orders KPI', {
                text: '0',
                description: 'Orders',
                dashboardMetric: 'orders',
              }),
              metricCardLayer('Conversion KPI', {
                text: '—',
                description: 'Conversion rate',
                dashboardMetric: 'conversion',
              }),
            ],
          },
          {
            type: 'container',
            name: 'Sales and channel insights',
            props: { text: '', layout: 'dashboardInsights', gap: 24, padding: 0 },
            children: [
              {
                type: 'container',
                name: 'Insight cards',
                props: { text: '', layout: 'dashboardCards', gap: 24, padding: 0 },
                children: [
                  analyticsPanelLayer('chart', 'Conversion chart', {
                    text: 'Conversion rate',
                    dashboardChart: 'conversion',
                    chartKind: 'bar',
                  }),
                  analyticsPanelLayer('chart', 'Channel mix chart', {
                    text: 'Channel mix',
                    dashboardChart: 'channels',
                    chartKind: 'donut',
                  }),
                ],
              },
              analyticsPanelLayer('chart', 'Performance chart', {
                text: 'Performance over time',
                dashboardChart: 'trend',
                chartKind: 'line',
              }),
            ],
          },
          analyticsPanelLayer('dataTable', 'Recent orders table', {
            text: 'Sample recent orders',
            dataRows: recentOrders,
          }),
          analyticsPanelLayer('dataTable', 'Channel performance table', {
            text: 'Channel performance',
            dashboardTable: 'channels',
          }),
        ],
      },
    ],
  },
}
