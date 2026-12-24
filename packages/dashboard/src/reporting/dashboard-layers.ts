import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import { analyticsComponentDefinitions } from '../components/component-definition-analytics.ts'
import type { BlockTemplate, BlockTemplateNode } from '@ui-builder/core/library'

type ContainerTemplate = Extract<BlockTemplateNode, { type: 'container' }>

export function dashboardSidebarLayer(brand: string, labels: string[] = []): ContainerTemplate {
  const destinations = ['Overview', 'Traffic', 'Orders'] as const

  return {
    type: 'container',
    name: 'Sidebar and mobile drawer',
    props: { text: '', layout: 'sidebar', padding: 14, gap: 5 },
    children: [
      {
        type: 'heading',
        name: 'Workspace title',
        props: { text: brand, headingLevel: 'h2', size: 'small' },
      },
      ...destinations.map((destination, index) => ({
        type: 'dashboardNavLink' as const,
        name: `${destination} link`,
        props: { text: labels[index]?.trim() || destination, dashboardView: destination },
      })),
    ],
  }
}

export function dashboardHeaderLayer(title: string, subtitle: string): ContainerTemplate {
  return {
    type: 'container',
    name: 'Dashboard header',
    props: { text: '', layout: 'toolbar', gap: 12, padding: 0 },
    children: [
      {
        type: 'container',
        name: 'Title and subtitle',
        props: { text: '', padding: 0, gap: 4 },
        children: [
          {
            type: 'heading',
            name: 'Dashboard title',
            props: { text: title, headingLevel: 'h2', size: 'large', mobileHeadingSize: '30px' },
          },
          {
            type: 'text',
            name: 'Dashboard subtitle',
            props: { text: subtitle, size: 'small', textStyle: 'muted' },
          },
        ],
      },
      { type: 'dashboardDateFilter', name: 'Date filter', props: { text: 'Date range' } },
    ],
  }
}

export function metricCardLayer(
  name: string,
  props: BlockProps,
  size: BlockProps['size'] = 'large',
  embedded = false,
): ContainerTemplate {
  const children: BlockTemplateNode[] = [
    {
      type: 'text',
      name: 'Metric label',
      props: { text: props.description || 'Metric', size: 'small', textStyle: 'muted' },
    },
    {
      type: 'metricValue',
      name: 'Metric value',
      props: { text: props.text, size, dashboardMetric: props.dashboardMetric },
    },
  ]

  if (props.metricChange) {
    let tone: BlockProps['tone'] = 'neutral'

    if (props.metricStatus === 'positive') {
      tone = 'success'
    } else if (props.metricStatus === 'negative') {
      tone = 'warning'
    }

    children.push({
      type: 'badge',
      name: 'Change',
      props: { text: props.metricChange, tone },
    })
  }

  if (props.metricComparison) {
    children.push({
      type: 'text',
      name: 'Comparison',
      props: { text: props.metricComparison, size: 'small', textStyle: 'muted' },
    })
  }

  return {
    type: 'container',
    name,
    props: embedded
      ? { text: '', padding: 0, gap: 2 }
      : { text: '', containerSurface: 'accent', gap: 6, padding: 16 },
    children,
  }
}

export function dashboardSummaryLayer(title: string, subtitle: string): ContainerTemplate {
  return {
    type: 'container',
    name: 'Store summary',
    props: { text: '', containerSurface: 'highlight', gap: 8, padding: 20 },
    children: [
      {
        type: 'heading',
        name: 'Summary title',
        props: { text: title, headingLevel: 'h3', size: 'medium' },
      },
      {
        type: 'text',
        name: 'Summary subtitle',
        props: { text: subtitle, size: 'small', textStyle: 'muted' },
      },
      {
        type: 'container',
        name: 'Summary metrics',
        props: { text: '', layout: 'toolbar', gap: 11, padding: 0 },
        children: [
          metricCardLayer(
            'Summary orders',
            { text: '0', description: 'Orders', dashboardMetric: 'orders' },
            'small',
            true,
          ),
          metricCardLayer(
            'Summary conversion',
            { text: '—', description: 'Conversion', dashboardMetric: 'conversion' },
            'small',
            true,
          ),
        ],
      },
    ],
  }
}

export const kpiCard: BlockTemplate = {
  label: 'KPI card',
  description: 'An editable label, metric value, and comparison grouped in a panel.',
  root: metricCardLayer('KPI card', {
    text: '24,680',
    description: 'Sessions',
    metricChange: '+12.4%',
    metricComparison: 'vs. previous month',
    metricStatus: 'positive',
  }),
}

export function analyticsPanelLayer(
  type: 'chart' | 'dataTable',
  name: string,
  props: BlockProps,
  searchPlaceholder = props.dashboardTable === 'channels' ? 'Search channels' : undefined,
): ContainerTemplate {
  const title = props.text || (type === 'chart' ? 'Chart' : 'Data table')

  const header: BlockTemplateNode[] = [
    {
      type: 'heading',
      name: 'Panel heading',
      props: { text: title, headingLevel: 'h3', size: 'small' },
      style: { base: { fontSize: 16, fontWeight: 600 } },
    },
  ]

  if (props.description) {
    header.push({
      type: 'text',
      name: 'Panel description',
      props: { text: props.description, size: 'small', textStyle: 'muted' },
    })
  }

  if (type === 'chart' && props.dashboardChart && props.dashboardChart !== 'manual') {
    header.push({ type: 'dashboardPeriod', name: 'Reporting period', props: { text: '' } })
  }

  const children: BlockTemplateNode[] = [
    {
      type: 'container',
      name: 'Panel header',
      props: { text: '', padding: 0, gap: 4 },
      children: header,
    },
  ]

  if (type === 'dataTable' && searchPlaceholder) {
    children.push({
      type: 'tableSearch',
      name: props.dashboardTable === 'channels' ? 'Channel search' : 'Table search',
      props: { text: searchPlaceholder },
    })
  }

  children.push({
    type,
    name: type === 'chart' ? 'Chart plot' : 'Table data',
    props: { ...props, text: title, description: '', bareData: true },
  })

  return {
    type: 'container',
    name,
    props: {
      text: '',
      layout: type === 'chart' ? 'chartPanel' : 'tablePanel',
      containerSurface: 'panel',
      gap: 12,
      padding: 16,
    },
    children,
  }
}

export const analyticsChartPanel: BlockTemplate = {
  label: 'Analytics chart panel',
  description: 'A heading, description, and ECharts plot in a reusable panel.',
  root: analyticsPanelLayer('chart', 'Analytics chart panel', {
    text: analyticsComponentDefinitions.chart.fields[0].defaultValue,
    description: 'Weekly sessions · last 6 weeks',
  }),
}

export const dataTablePanel: BlockTemplate = {
  label: 'Data table panel',
  description: 'A heading, description, and sortable data table in a reusable panel.',
  root: analyticsPanelLayer('dataTable', 'Data table panel', {
    text: analyticsComponentDefinitions.dataTable.fields[0].defaultValue,
    description: 'Sessions and orders by channel',
  }),
}

export const searchableTable: BlockTemplate = {
  label: 'Searchable table',
  description: 'A sortable table with its search box connected. Paste spreadsheet rows to start.',
  root: analyticsPanelLayer(
    'dataTable',
    'Searchable table',
    { text: 'Records', dataRows: '', dashboardTable: 'manual' },
    'Search records',
  ),
}

export function dashboardSidebarFontSize(type: string, size?: number | null) {
  if (type === 'heading') {
    return Math.max(size ?? 0, 20)
  }

  if (type === 'text') {
    return Math.max(size ?? 0, 13)
  }

  return size
}
