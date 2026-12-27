export type {} from './fields.ts'

import * as v from 'valibot'
import { numberBetween } from '@ui-builder/core/validation'
import { dashboardSelect as select } from './fields.ts'
import type { ExtraField } from '@ui-builder/core/componentFields'
import { sampleDashboardData } from '../reporting/dashboard-data.ts'
import { description, text, toggle } from '@ui-builder/core/componentFields'
import type { ComponentDefinition } from '@ui-builder/core/componentDefinitions'

export const analyticsComponentDefinitions = {
  metric: {
    label: 'KPI card',
    category: 'Analytics',
    fields: [
      text('24,680', 'Value'),
      description('Sessions', 'Metric name'),
      {
        key: 'metricChange',
        label: 'Change',
        control: 'text',
        section: 'Content',
        defaultValue: '+12.4%',
      },
      {
        key: 'metricComparison',
        label: 'Comparison period',
        control: 'text',
        section: 'Content',
        defaultValue: 'vs. previous month',
      },
      select('metricStatus', 'Change status', 'positive'),
      select('dashboardMetric', 'Data source', 'manual', 'Content'),
    ],
  },
  chart: {
    label: 'Analytics chart',
    category: 'Analytics',
    fields: [
      text('Sessions over time', 'Chart title'),
      description('Last 6 weeks', 'Subtitle'),
      select('dashboardChart', 'Data source', 'manual', 'Content'),
      {
        key: 'dataRows',
        label: 'Chart data',
        control: 'textarea',
        section: 'Content',
        defaultValue:
          'Feb 16 | 3100\nFeb 23 | 3700\nMar 2 | 3500\nMar 9 | 4600\nMar 16 | 4300\nMar 23 | 5480',
      },
      select('chartKind', 'Chart type', 'line'),
      {
        key: 'chartCurrency',
        label: 'Currency code (minor units)',
        control: 'text',
        section: 'Content',
        defaultValue: '',
      },
    ],
  },
  metricValue: {
    label: 'Metric value',
    category: 'Analytics',
    fields: [
      text('0', 'Value'),
      select('dashboardMetric', 'Data source', 'manual', 'Content'),
      select('size', 'Size', 'large'),
      {
        key: 'metricCurrency',
        label: 'Live currency code (minor units)',
        control: 'text',
        section: 'Content',
        defaultValue: '',
      },
    ],
  },
  metricComparison: {
    label: 'Metric comparison',
    category: 'Analytics',
    fields: [
      text('No comparable period', 'Fallback text'),
      select('dashboardMetric', 'Data source', 'orders', 'Content'),
    ],
  },
  targetProgress: {
    label: 'Target progress',
    category: 'Analytics',
    fields: [
      text('Order target', 'Title'),
      description('Track progress toward a goal.', 'Subtitle'),
      select('dashboardMetric', 'Data source', 'manual', 'Content'),
      {
        key: 'targetValue',
        label: 'Target value',
        control: 'text',
        section: 'Content',
        defaultValue: '500',
      },
      {
        key: 'targetActual',
        label: 'Manual actual value',
        control: 'text',
        section: 'Content',
        defaultValue: '325',
      },
    ],
  },
  dashboardWorkspaceBar: {
    label: 'Dashboard workspace bar',
    category: 'Analytics',
    fields: [
      text('Fieldwork', 'Workspace name'),
      description('Store team', 'Account label'),
      {
        key: 'workspaceNotice',
        label: 'Activity message',
        control: 'text',
        section: 'Content',
        defaultValue: 'Review fulfillment and check items near their reorder point.',
      },
    ],
  },
  rankedList: {
    label: 'Ranked list',
    category: 'Analytics',
    fields: [
      text('Top products', 'List title'),
      description('By units sold', 'Subtitle'),
      {
        key: 'dataRows',
        label: 'Ranking data',
        control: 'textarea',
        section: 'Content',
        defaultValue: 'Canvas tote | 18\nTravel bottle | 12\nField notebook | 5',
      },
      {
        key: 'rankingUnit',
        label: 'Unit label',
        control: 'text',
        section: 'Content',
        defaultValue: 'units',
      },
    ],
  },
  dashboardNavLink: {
    label: 'Dashboard navigation link',
    category: 'Analytics',
    fields: [
      text('Overview', 'Label'),
      select('dashboardView', 'Dashboard view', 'Overview', 'Content'),
    ],
  },
  dashboardDateFilter: {
    label: 'Dashboard date filter',
    category: 'Analytics',
    fields: [text('Date range', 'Accessible label')],
  },
  dashboardSummary: {
    label: 'Dashboard summary',
    category: 'Analytics',
    fields: [
      text('Your store at a glance', 'Heading'),
      description('Track engagement and sales across your storefront.', 'Subtitle'),
    ],
  },
  dashboardSidebar: {
    label: 'Dashboard sidebar',
    category: 'Analytics',
    fields: [
      text('Fieldwork Market', 'Workspace name'),
      {
        key: 'dataRows',
        label: 'View names',
        control: 'textarea',
        section: 'Content',
        defaultValue: 'Overview\nTraffic\nOrders',
      },
    ],
  },
  dashboardHeader: {
    label: 'Dashboard header',
    category: 'Analytics',
    fields: [
      text('Store performance', 'Heading'),
      description('Sales and traffic across your store', 'Subtitle'),
    ],
  },
  dashboardBreadcrumbs: {
    label: 'Dashboard breadcrumbs',
    category: 'Analytics',
    fields: [text('Analytics', 'Parent label')],
  },
  dashboard: {
    label: 'Store dashboard',
    category: 'Analytics',
    fields: [
      text('Fieldwork Market', 'Workspace name'),
      description('Sample analytics', 'Data label'),
      {
        key: 'dataRows',
        label: 'Analytics data',
        control: 'textarea',
        section: 'Content',
        defaultValue: sampleDashboardData,
      },
      select('chartKind', 'Chart type', 'line'),
    ],
  },
  tableSearch: {
    label: 'Table search',
    category: 'Analytics',
    fields: [text('Search channels', 'Search placeholder')],
  },
  tableDatePicker: {
    label: 'Table date picker',
    category: 'Analytics',
    fields: [
      text('Date', 'Label and table column'),
      ...(
        [
          ['dateFilterTimeZone', 'Calendar time zone', 'UTC'],
          ['dateFilterStatuses', 'Allowed statuses (comma-separated)', ''],
          ['dateFilterLabel', 'Filter selector label', 'Date range'],
        ] as const
      ).map(([key, label, defaultValue]) => ({
        key,
        label,
        defaultValue,
        control: 'text' as const,
        section: 'Content' as const,
      })),
      toggle('dateFilterWeeklyPresets', 'Use 1–3 week presets', 'Content'),
      toggle('dateFilterStartsNextWeek', 'Start with a one-week cutoff', 'Content'),
    ],
  },
  tableDateRangePicker: {
    label: 'Table date range picker',
    category: 'Analytics',
    fields: [
      text('Date', 'Table column'),
      {
        key: 'dateFilterLabel',
        label: 'Range label',
        defaultValue: 'Date range',
        control: 'text',
        section: 'Content',
      },
      {
        key: 'dateFilterTimeZone',
        label: 'Calendar time zone',
        defaultValue: 'UTC',
        control: 'text',
        section: 'Content',
      },
    ],
  },
  dashboardPeriod: {
    label: 'Reporting period',
    category: 'Analytics',
    fields: [text('', 'Label prefix')],
  },
  dataTable: {
    label: 'Data table',
    category: 'Analytics',
    fields: [
      text('Traffic sources', 'Table title'),
      description('Sessions and orders by channel', 'Subtitle'),
      {
        key: 'dataRows',
        label: 'Table data',
        control: 'textarea',
        section: 'Content',
        defaultValue:
          'Channel | Sessions | Orders\nOrganic search | 10240 | 386\nDirect | 6420 | 248\nEmail | 3980 | 217\nSocial | 2720 | 71\nReferral | 1320 | 38',
      },
      select('dashboardTable', 'Data source', 'manual', 'Content'),
      {
        key: 'tableStatusFilters',
        label: 'Show status filters',
        control: 'toggle',
        section: 'Content',
        defaultValue: true,
      },
      {
        key: 'tableSearchColumns',
        label: 'Search columns (comma-separated)',
        control: 'text',
        section: 'Content',
        defaultValue: '',
      },
      toggle('tableRowDetails', 'Open row details', 'Content'),
      {
        key: 'tableDetailColumns',
        label: 'Detail-only columns (comma-separated)',
        control: 'text',
        section: 'Content',
        defaultValue: '',
      },
      select('tableSummaryColumnCount', 'Summary columns', '2'),
      select('tableDetailColumnCount', 'Detail columns', '1'),
      {
        key: 'tableWideSummaryField',
        label: 'Full-width summary field',
        control: 'text',
        section: 'Content',
        defaultValue: '',
      },
    ],
  },
} satisfies Record<string, ComponentDefinition>

type AnalyticsComponentKeys = Record<keyof typeof analyticsComponentDefinitions, true>

declare module '@ui-builder/core/componentRegistry' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Register the Dashboard component keys.
  interface InstalledComponentKeys extends AnalyticsComponentKeys {}
}

export const analyticsComponentSchemas = {
  tableSearch: {
    searchTarget: v.optional(v.pipe(v.string(), v.maxLength(128))),
    searchDelay: v.optional(v.pipe(numberBetween(0, 2000), v.integer())),
  },
  chart: { bareData: v.optional(v.boolean()) },
  dataTable: { bareData: v.optional(v.boolean()) },
  rankedList: { bareData: v.optional(v.boolean()) },
}

const optionalCurrencyCode = v.pipe(
  v.string(),
  v.trim(),
  v.toUpperCase(),
  v.regex(/^(?:[A-Z]{3})?$/),
)

export function analyticsFieldSchema(field: ExtraField): v.GenericSchema | undefined {
  if (typeof field.defaultValue !== 'string') {
    return
  }

  if (field.key === 'metricCurrency' || field.key === 'chartCurrency') {
    return v.optional(optionalCurrencyCode, field.defaultValue)
  }

  if (field.key === 'rankingUnit') {
    return v.optional(v.pipe(v.string(), v.trim(), v.maxLength(32)), field.defaultValue)
  }
}
