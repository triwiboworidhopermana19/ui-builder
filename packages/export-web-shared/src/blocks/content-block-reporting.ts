import { dashboardPeriods } from '@ui-builder/dashboard/dashboardOptions'
import { parseRankingRows, tableDateOptions } from '@ui-builder/dashboard/analyticsData'
import type { LayoutNode } from '@ui-builder/core/layout'
import { element as el, type ElementNode } from '../markup.ts'
import type { ExportRenderer, RenderContext } from '../render.ts'
import { renderChart, renderDataTable } from '../reporting.ts'
import { renderTargetProgress, renderWorkspaceBar } from './dashboard-workspace.ts'

const viewIcons = {
  Overview: 'dashboard',
  Traffic: 'chart',
  Orders: 'dataTable',
} as const

function dashboardMetricName(metric: LayoutNode['props']['dashboardMetric']) {
  return metric && metric !== 'manual' ? metric : undefined
}

function renderStatistic(props: LayoutNode['props'], subtitle?: ElementNode) {
  let change: ElementNode | undefined

  if (props.metricChange) {
    const comparison = props.metricComparison ? ' ' + props.metricComparison : ''
    change = el('small', {}, props.metricChange, comparison)
  }

  return el(
    'div',
    { class: `statistic tone-${props.tone ?? 'neutral'}` },
    el('strong', { 'data-metric': dashboardMetricName(props.dashboardMetric) }, props.text),
    subtitle,
    change,
  )
}

function renderRankedList(props: LayoutNode['props'], subtitle?: ElementNode) {
  const rows = parseRankingRows(props.dataRows ?? '')
  const highest = Math.max(1, ...rows.map(({ value }) => value))
  const number = new Intl.NumberFormat('en-US')
  const title = props.text || 'Ranked list'

  const entries = rows.map(({ label, value }) =>
    el(
      'li',
      {},
      el('span', { class: 'ranked-report-label' }, label),
      el(
        'strong',
        { class: 'ranked-report-value' },
        number.format(value),
        props.rankingUnit ? el('small', {}, ' ' + props.rankingUnit) : undefined,
      ),
      el(
        'span',
        { class: 'ranked-report-track', 'aria-hidden': 'true' },
        el('span', {
          style: 'inline-size:' + (value / highest) * 100 + '%',
        }),
      ),
    ),
  )

  return el(
    'section',
    { class: 'data-panel', 'aria-label': title },
    props.bareData ? undefined : el('h3', {}, title),
    props.bareData ? undefined : subtitle,
    rows.length
      ? el('ol', { class: 'ranked-report', role: 'list' }, ...entries)
      : el('p', { class: 'muted' }, 'No ranked results yet.'),
  )
}

export function renderReportingBlock(
  renderer: ExportRenderer,
  node: LayoutNode,
  context: RenderContext,
): ElementNode | undefined {
  const { props } = node
  const { text, description } = props
  const subtitle = description ? el('p', { class: 'muted' }, description) : undefined

  switch (node.type) {
    case 'statistic':
    case 'metric':
      return renderStatistic(props, subtitle)

    case 'metricValue':
      return el(
        'strong',
        {
          class: 'metric-value',
          'data-metric': dashboardMetricName(props.dashboardMetric),
        },
        text,
      )

    case 'metricComparison':
      return el(
        'p',
        {
          class: 'dashboard-metric-comparison',
          'data-metric-comparison': dashboardMetricName(props.dashboardMetric),
          'data-comparison-fallback': text,
          'data-tone': 'neutral',
        },
        text,
      )

    case 'targetProgress':
      return renderTargetProgress(node, context)

    case 'dashboardWorkspaceBar':
      return renderWorkspaceBar(renderer, node, context)

    case 'dashboardNavLink':
      return el(
        'button',
        {
          type: 'button',
          class: 'dashboard-nav',
          'data-dashboard-view': props.dashboardView,
          'data-dashboard-nav-link': '',
          'aria-pressed': 'false',
          title: text || props.dashboardView,
        },
        renderer.navigationIcon(viewIcons[props.dashboardView ?? 'Overview']),
        el('span', {}, text || props.dashboardView || 'Overview'),
      )

    case 'dashboardBreadcrumbs':
      return el(
        'nav',
        { class: 'export-dashboard-breadcrumbs', 'aria-label': 'Breadcrumb' },
        el(
          'ol',
          {},
          el(
            'li',
            {},
            el('span', { 'data-dashboard-breadcrumb-label': '' }, text),
            el('button', { type: 'button', 'data-dashboard-view': 'Overview', hidden: true }, text),
          ),
          el(
            'li',
            { 'aria-current': 'page' },
            renderer.navigationIcon('chevron'),
            el('span', { 'data-dashboard-current': '' }, 'Overview'),
          ),
        ),
      )

    case 'dashboardPeriod':
      return el(
        'p',
        { class: 'export-dashboard-report-period' },
        text ? el('span', {}, text) : undefined,
        el('span', { 'data-reporting-period': '' }),
      )

    case 'dashboardDateFilter':
      return el(
        'label',
        { class: 'export-dashboard-date-filter' },
        renderer.navigationIcon('calendar'),
        el(
          'select',
          { 'aria-label': text || 'Date range', 'data-dashboard-period': '' },
          ...dashboardPeriods.map(({ value, label }) =>
            el('option', { value, selected: value === context.dashboardInitialPeriod }, label),
          ),
        ),
      )

    case 'tableDateRangePicker':
      return el(
        'fieldset',
        {
          class: 'table-date-filter table-date-range-filter',
          'data-table-date-filter': text || 'Date',
          'data-table-date-range': '',
          'data-date-time-zone': props.dateFilterTimeZone,
          disabled: true,
        },
        el('legend', {}, props.dateFilterLabel || 'Date range'),
        el(
          'div',
          { class: 'table-date-range-fields' },
          el(
            'label',
            {},
            el('span', {}, 'Start date'),
            el('input', { type: 'date', 'data-range-start': '' }),
          ),
          el(
            'label',
            {},
            el('span', {}, 'End date'),
            el('input', { type: 'date', 'data-range-end': '' }),
          ),
        ),
        el('p', {
          id: 'range-error-' + node.id,
          class: 'table-date-range-error',
          'data-range-error': '',
          role: 'alert',
          hidden: true,
        }),
        el(
          'div',
          { class: 'table-date-range-actions' },
          el(
            'button',
            { class: 'table-date-apply', type: 'button', 'data-range-apply': '' },
            'Apply',
          ),
          el(
            'button',
            { class: 'table-date-clear', type: 'button', 'data-range-clear': '' },
            'Clear',
          ),
        ),
      )

    case 'tableDatePicker':
      return el(
        'div',
        {
          class: 'table-date-filter',
          'data-table-date-filter': text || 'Date',
          'data-date-time-zone': props.dateFilterTimeZone,
          'data-date-statuses': props.dateFilterStatuses,
        },
        el(
          'label',
          {},
          el('span', {}, props.dateFilterLabel || 'Date range'),
          el(
            'select',
            { disabled: true },
            ...tableDateOptions(props.dateFilterWeeklyPresets).map(({ value, label }) =>
              el(
                'option',
                { value, selected: value === (props.dateFilterStartsNextWeek ? 'week' : 'any') },
                label,
              ),
            ),
          ),
        ),
        props.dateFilterWeeklyPresets
          ? undefined
          : el(
              'div',
              { class: 'table-date-filter-custom', hidden: true },
              el('label', {}, el('span', {}, text || 'Date'), el('input', { type: 'date' })),
              el(
                'button',
                { class: 'table-date-apply', type: 'button', disabled: true },
                'Apply date',
              ),
            ),
      )

    case 'dataTable':
      return renderDataTable(node, context)

    case 'chart':
      return renderChart(renderer, node)

    case 'rankedList':
      return renderRankedList(props, subtitle)

    default:
      return undefined
  }
}
