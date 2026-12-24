import { analyticsPanelLayer, metricCardLayer } from './dashboard-layers.ts'
import type { BlockTemplate } from '@ui-builder/core/library'

export const analyticsOverview: BlockTemplate = {
  label: 'Analytics overview',
  description: 'A dashboard with KPI cards, a traffic chart, and a sortable sources table.',
  root: {
    type: 'container',
    name: 'Analytics overview',
    props: { text: '', landmark: 'section', gap: 16, padding: 20, background: '#f3f6f4' },
    children: [
      {
        type: 'container',
        name: 'Dashboard heading',
        props: { text: '', gap: 3, padding: 0 },
        children: [
          {
            type: 'heading',
            name: 'Dashboard title',
            props: {
              text: 'Store analytics',
              headingLevel: 'h2',
              size: 'large',
              mobileHeadingSize: '30px',
            },
          },
          {
            type: 'text',
            name: 'Reporting period',
            props: { text: 'Sample data · Feb 16–Mar 29, 2026', textStyle: 'muted', size: 'small' },
          },
        ],
      },
      {
        type: 'container',
        name: 'Key metrics',
        props: {
          text: '',
          layout: 'row',
          gap: 12,
          padding: 0,
          stackOnMobile: true,
          matchRowHeights: true,
        },
        children: [
          metricCardLayer('Sessions', {
            text: '24,680',
            description: 'Sessions',
            metricChange: '+12.4%',
            metricComparison: 'vs. previous 6 weeks',
            metricStatus: 'positive',
          }),
          metricCardLayer('Orders', {
            text: '960',
            description: 'Orders',
            metricChange: '+8.2%',
            metricComparison: 'vs. previous 6 weeks',
            metricStatus: 'positive',
          }),
          metricCardLayer('Conversion rate', {
            text: '3.89%',
            description: 'Conversion rate',
            metricChange: '−0.15 pp',
            metricComparison: 'vs. previous 6 weeks',
            metricStatus: 'negative',
          }),
        ],
      },
      {
        type: 'container',
        name: 'Traffic breakdown',
        props: { text: '', layout: 'split', gap: 12, padding: 0 },
        children: [
          analyticsPanelLayer('chart', 'Sessions over time', {
            text: 'Sessions over time',
            description: 'Weekly sessions · last 6 weeks',
          }),
          analyticsPanelLayer('dataTable', 'Traffic sources', {
            text: 'Traffic sources',
            description: 'Sessions and orders by channel',
          }),
        ],
      },
    ],
  },
}
