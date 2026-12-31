import type { BlockTemplateNode } from '@ui-builder/core/layout'
import {
  analyticsPanelLayer,
  dashboardSidebarLayer,
  metricCardLayer,
} from '@ui-builder/dashboard/dashboardLayers'
import type { DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { readDashboardRows, sampleDashboardData } from '@ui-builder/dashboard/dashboardData'
import { block, group, heading, page, paragraph } from './starter-layout'

const ink = '#132d33'
const muted = '#516669'
const surface = '#ffffff'
const edge = '#d3e0e0'
const teal = '#0b695d'

const cardStyle = { base: { customCss: `border: 1px solid ${edge}; border-radius: 10px` } }

const dailyShares = [11, 25, 40, 54, 70, 89, 100]
const sampleDailyRows = readDashboardRows(sampleDashboardData)
  .flatMap(({ date, channel, sessions, orders }) =>
    dailyShares.map((share, index) => {
      const previous = dailyShares[index - 1] ?? 0
      const day = new Date(Date.parse(date) + index * 86_400_000).toISOString().slice(0, 10)
      return [
        day,
        channel,
        Math.round((sessions * share) / 100) - Math.round((sessions * previous) / 100),
        Math.round((orders * share) / 100) - Math.round((orders * previous) / 100),
      ].join(' | ')
    }),
  )
  .join('\n')

function reportIntro(title: string, body: string) {
  return group(
    'Report introduction',
    [
      heading(title, 'h1', {
        base: {
          textColor: ink,
          fontSize: 38,
          customCss: 'line-height: 1.06; letter-spacing: -0.05em',
        },
        mobile: {
          textColor: ink,
          fontSize: 29,
          customCss: 'line-height: 1.1; letter-spacing: -0.045em',
        },
      }),
      paragraph(body, { base: { textColor: muted, fontSize: 15, customCss: 'max-width: 65ch' } }),
    ],
    { gap: 6 },
  )
}

function dashboardToolbar() {
  return group(
    'Report toolbar',
    [
      group(
        'Report position',
        [
          { name: 'Breadcrumb', type: 'dashboardBreadcrumbs', props: { text: 'Analytics' } },
          paragraph('Sample data', {
            base: {
              textColor: muted,
              fontSize: 12,
              fontWeight: 600,
              customCss: 'background: #edf4f3; padding: 3px 8px; border-radius: 5px',
            },
          }),
        ],
        { layout: 'inline', gap: 10 },
        { base: { customCss: 'margin-inline-end: auto' } },
      ),
      { name: 'Date filter', type: 'dashboardDateFilter', props: { text: 'Date range' } },
    ],
    {
      layout: 'toolbar',
      gap: 12,
      padding: 12,
      background: surface,
      sectionAnchor: 'fieldwork-report-controls',
    },
    cardStyle,
  )
}

function reportingMetrics(
  metrics: ReadonlyArray<readonly [string, 'orders' | 'sessions' | 'conversion']>,
  sectionAnchor?: string,
) {
  const style = {
    base: { customCss: `${cardStyle.base.customCss}; padding: 15px` },
    mobile: { customCss: `${cardStyle.base.customCss}; padding: 10px` },
  }

  return group(
    'Key metrics',
    metrics.map(([label, metric]) => {
      const card = metricCardLayer(label, {
        text: '—',
        description: label,
        dashboardMetric: metric,
      })
      return {
        ...card,
        props: {
          ...card.props,
          gap: 7,
          background: surface,
          padding: 0,
          containerSurface: 'panel',
        },
        style,
        children: [
          ...card.children,
          {
            name: `${label} comparison`,
            type: 'metricComparison' as const,
            props: { text: 'No comparable period', dashboardMetric: metric },
          },
        ],
      }
    }),
    { layout: 'dashboardCards', gap: 12, sectionAnchor },
  )
}

function report(view: DashboardView, children: BlockTemplateNode[]) {
  return group(`${view} report`, children, {
    landmark: 'section',
    dashboardReportView: view,
    gap: 17,
  })
}

function twoColumnReport(name: string, children: BlockTemplateNode[]) {
  return group(name, children, {
    layout: 'split',
    stackOnMobile: true,
    matchRowHeights: true,
    gap: 14,
  })
}

function trafficChart() {
  return analyticsPanelLayer('chart', 'Sessions trend', {
    text: 'Sessions over time',
    dashboardChart: 'trend',
    chartKind: 'line',
  })
}

function channelReport() {
  return analyticsPanelLayer('dataTable', 'Channel performance', {
    text: 'Channel performance',
    description: 'Search acquisition channels and compare sessions, orders, and conversion rates.',
    dashboardTable: 'channels',
  })
}

function overviewReport() {
  const orders = sampleOrdersTable()

  return report('Overview', [
    reportIntro(
      'Store overview',
      'Check progress toward your order target and see what needs attention.',
    ),
    twoColumnReport('Performance summary', [
      reportingMetrics(
        [
          ['Orders', 'orders'],
          ['Sessions', 'sessions'],
          ['Conversion rate', 'conversion'],
        ],
        'fieldwork-overview-metrics',
      ),
      {
        name: 'Order target',
        type: 'targetProgress',
        props: {
          text: 'Order target',
          description: 'Orders in the selected date range',
          dashboardMetric: 'orders',
          targetValue: '450',
          targetActual: '0',
        },
      },
    ]),
    twoColumnReport('Traffic and acquisition', [
      trafficChart(),
      analyticsPanelLayer('chart', 'Channel mix', {
        text: 'Sessions by channel',
        dashboardChart: 'channels',
        chartKind: 'donut',
      }),
    ]),
    group('Store operations', [
      heading('Store operations', 'h2', { base: { fontSize: 23, textColor: ink } }),
      ...(orders ? [orders] : []),
      inventoryWatchlist(),
    ]),
    channelReport(),
  ])
}

function trafficReport() {
  return report('Traffic', [
    reportIntro('Traffic', 'See where visitors come from and how visits turn into orders.'),
    reportingMetrics([
      ['Sessions', 'sessions'],
      ['Conversion rate', 'conversion'],
    ]),
    twoColumnReport('Acquisition and conversion', [
      trafficChart(),
      analyticsPanelLayer('chart', 'Conversion trend', {
        text: 'Conversion over time',
        dashboardChart: 'conversion',
        chartKind: 'bar',
      }),
    ]),
    channelReport(),
  ])
}

function sampleOrdersTable() {
  const dashboard = block('storeDashboard')
  const content =
    dashboard.type === 'container' &&
    dashboard.children.find((node) => node.name === 'Dashboard content')
  return content && content.type === 'container'
    ? content.children.find((node) => node.name === 'Recent orders table')
    : undefined
}

function inventoryWatchlist() {
  return analyticsPanelLayer('dataTable', 'Inventory watchlist', {
    text: 'Inventory watchlist',
    description: 'Sample inventory at or below the reorder point.',
    dashboardTable: 'manual',
    dataRows:
      'Product | In stock | Reorder at | Incoming\nMoss Glaze Mug | 9 | 12 | 36\nWoven Throw | 4 | 8 | 16\nStudio Pitcher | 2 | 5 | 12',
  })
}

function orderReport() {
  const orders = sampleOrdersTable()
  return report('Orders', [
    reportIntro(
      'Orders',
      'Review order volume, check fulfillment, and find stock that needs attention.',
    ),
    reportingMetrics([
      ['Orders', 'orders'],
      ['Conversion rate', 'conversion'],
    ]),
    analyticsPanelLayer('chart', 'Orders trend', {
      text: 'Orders over time',
      dashboardChart: 'trend',
      chartKind: 'line',
    }),
    group(
      'Fulfillment and inventory snapshot',
      [
        heading('Fulfillment & inventory', 'h2', { base: { fontSize: 23, textColor: ink } }),
        paragraph(
          'Sample operational records. The date filter applies to the metrics and trend above.',
          { base: { fontSize: 14, textColor: muted } },
        ),
        ...(orders ? [orders] : []),
        group(
          'Product and shipment reports',
          [
            {
              name: 'Product rankings',
              type: 'rankedList',
              props: {
                text: 'Top products',
                description: 'Units sold in the sample week',
                rankingUnit: 'sold',
                dataRows:
                  'Moss Glaze Mug | 46\nWoven Throw | 31\nAshwood Tray | 24\nLinen Napkins | 19\nStudio Pitcher | 14',
              },
            },
            analyticsPanelLayer('chart', 'Shipment chart', {
              text: 'Fulfillment status',
              chartKind: 'donut',
              dashboardChart: 'manual',
              dataRows: 'Delivered | 67\nShipped | 24\nProcessing | 16\nReturned | 3',
            }),
          ],
          { layout: 'row', stackOnMobile: true, matchRowHeights: true, gap: 13 },
        ),
        inventoryWatchlist(),
      ],
      { gap: 13 },
    ),
  ])
}

export function dashboardPage() {
  const navigation = dashboardSidebarLayer('Fieldwork')
  return page('home', 'Overview', [
    group(
      'Fieldwork analytics',
      [
        {
          ...navigation,
          props: { ...navigation.props, sectionAnchor: 'fieldwork-navigation' },
          children: [
            heading('Fieldwork', 'h2', { base: { textColor: '#f0f8f6', fontWeight: 800 } }),
            paragraph('Store workspace', {
              base: {
                textColor: '#afc7c6',
                fontSize: 12,
                customCss: 'padding-inline: 0.65rem; margin-bottom: 0.45rem',
              },
            }),
            ...navigation.children.slice(1),
          ],
        },
        group(
          'Dashboard content',
          [
            {
              name: 'Workspace bar',
              type: 'dashboardWorkspaceBar',
              props: {
                text: 'Fieldwork',
                description: 'Store team',
                workspaceNotice: 'Three sample products are below their reorder point.',
              },
            },
            dashboardToolbar(),
            overviewReport(),
            trafficReport(),
            orderReport(),
          ],
          {
            gap: 19,
          },
          {
            base: { customCss: 'padding: 23px' },
            mobile: { customCss: 'padding: 8px; gap: 14px' },
          },
        ),
      ],
      {
        layout: 'dashboard',
        dashboardTheme: 'admin',
        dashboardInitialPeriod: '14',
        dashboardRows: sampleDailyRows,
        dashboardBackground: '#f1f6f6',
        dashboardSurface: surface,
        dashboardText: ink,
        dashboardAccent: teal,
        sectionAnchor: 'admin-overview',
        gap: 0,
      },
    ),
  ])
}
