import {
  parseChartRows,
  parseTableRows,
  selectTableColumns,
  splitTableColumns,
  tableRecordDetail,
  tableSortOptions,
  tableStatusColumn,
  tableStatusKey,
  tableStatusOptions,
  tableStatusTone,
} from '@ui-builder/dashboard/analyticsData'
import { formatRecordValue } from '@ui-builder/dashboard/recordFormat'
import { conversion, getDashboardReport } from '@ui-builder/dashboard/dashboardData'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import type { LayoutNode } from '@ui-builder/core/layout'
import { element as el, type MarkupNode } from './markup.ts'
import type { ExportRenderer, RenderContext } from './render.ts'

type RecordDetail = ReturnType<typeof tableRecordDetail>

type RecordDetails = {
  rows: RecordDetail[]
  summaryColumns: BlockProps['tableSummaryColumnCount']
  detailColumns: BlockProps['tableDetailColumnCount']
}

function renderTableCell(
  cell: string,
  label: string | undefined,
  isStatus: boolean,
  detail?: RecordDetail,
) {
  const tone = isStatus ? tableStatusTone(cell) : undefined
  let value: MarkupNode = cell

  if (detail) {
    value = el(
      'button',
      {
        type: 'button',
        class: 'record-details-trigger',
        'aria-haspopup': 'dialog',
        'data-open-record-details': JSON.stringify(detail),
      },
      cell || 'View details',
      ' ',
      el('span', { 'aria-hidden': 'true' }, '›'),
    )
  } else if (tone) {
    value = el('span', { 'data-status-tone': tone }, cell)
  }

  return el(
    'td',
    {
      role: 'cell',
      'data-record-status': isStatus ? '' : undefined,
      'data-table-cell-value': detail ? cell : undefined,
    },
    label === undefined
      ? undefined
      : el('span', { 'data-column-label': label, 'aria-hidden': 'true' }),
    value,
  )
}

function renderStatusFilters(options: ReturnType<typeof tableStatusOptions>) {
  return el(
    'div',
    { class: 'record-status-filters', role: 'group', 'aria-label': 'Filter by status' },
    ...options.map(({ value, label }) =>
      el(
        'button',
        {
          type: 'button',
          'data-table-status-filter': value,
          'aria-label': value ? undefined : 'All statuses',
          'aria-pressed': String(!value),
        },
        label,
      ),
    ),
  )
}

function renderRecordSort(headers: string[]) {
  return el(
    'label',
    { class: 'record-sort' },
    el('span', {}, 'Sort by'),
    el(
      'select',
      { 'data-record-sort': '' },
      el('option', { value: '' }, 'Original order'),
      ...tableSortOptions(headers).map(({ value, label }) => el('option', { value }, label)),
    ),
  )
}

function renderRecordDetails({ summaryColumns, detailColumns }: RecordDetails) {
  return el(
    'dialog',
    { class: 'record-details-dialog', 'aria-label': 'Record details' },
    el(
      'div',
      { class: 'record-details-back' },
      el(
        'button',
        { type: 'button', 'data-close-record-details': '', autofocus: true },
        el('span', { 'aria-hidden': 'true' }, '←'),
        ' Back to list',
      ),
    ),
    el(
      'div',
      { class: 'record-details-content' },
      el(
        'header',
        {},
        el('p', { class: 'record-details-label', 'data-record-detail-label': '' }),
        el('h2', { 'data-record-detail-title': '' }),
      ),
      el('dl', {
        class: 'record-details-fields record-details-summary',
        'data-record-detail-summary': '',
        'data-record-columns': summaryColumns,
      }),
      el('dl', {
        class: 'record-details-fields record-details-extra',
        'data-record-detail-extra': '',
        'data-record-columns': detailColumns,
      }),
    ),
  )
}

function renderTable(
  headers: string[],
  rows: string[][],
  {
    caption,
    dynamic,
    searchColumns,
    recordCards,
    statusFilters,
    rowDetails,
  }: {
    caption: string
    dynamic?: string
    searchColumns?: string
    recordCards: boolean
    statusFilters: boolean
    rowDetails?: RecordDetails
  },
) {
  const statusColumn = recordCards ? tableStatusColumn(headers) : -1
  const options = statusFilters ? tableStatusOptions(rows, statusColumn) : []

  const grid = el(
    'div',
    { class: 'table-scroll', tabindex: recordCards ? 0 : undefined },
    recordCards && rows.length ? renderRecordSort(headers) : undefined,
    el(
      'table',
      {
        role: 'table',
        'aria-label': caption || 'Data table',
        'data-data-table': '',
        'data-dashboard-table': dynamic,
        'data-table-search-columns': searchColumns?.trim() || undefined,
      },
      el(
        'thead',
        { role: 'rowgroup' },
        el(
          'tr',
          { role: 'row' },
          ...headers.map((heading, index) =>
            el(
              'th',
              { scope: 'col', role: 'columnheader' },
              recordCards ? el('span', { class: 'record-column-name' }, heading) : undefined,
              el(
                'button',
                { type: 'button', 'data-sort-column': index },
                heading,
                recordCards
                  ? el('span', { class: 'data-table-sort-mark', 'aria-hidden': 'true' }, ' ↕')
                  : ' ↕',
              ),
            ),
          ),
        ),
      ),
      el(
        'tbody',
        { role: 'rowgroup' },
        ...rows.map((row, rowIndex) =>
          el(
            'tr',
            {
              role: 'row',
              'data-record-index': recordCards ? rowIndex : undefined,
              'data-status-key': options.length ? tableStatusKey(row[statusColumn]) : undefined,
            },
            ...row.map((cell, index) =>
              renderTableCell(
                cell,
                recordCards ? headers[index] : undefined,
                index === statusColumn,
                index === 0 ? rowDetails?.rows[rowIndex] : undefined,
              ),
            ),
          ),
        ),
      ),
    ),
  )

  if (!recordCards || !rows.length) {
    return [grid]
  }

  return [
    options.length ? renderStatusFilters(options) : undefined,
    grid,
    el(
      'div',
      {
        class: 'data-table-empty record-filter-empty',
        'data-record-filter-empty': '',
        hidden: true,
      },
      el('p', { role: 'status' }, 'No table rows match your filters.'),
      el('button', { type: 'button', 'data-clear-table-filters': '' }, 'Clear filters'),
    ),
    rowDetails ? renderRecordDetails(rowDetails) : undefined,
  ]
}

export function renderChart(renderer: ExportRenderer, node: LayoutNode) {
  renderer.hasCharts = true

  const { text, dashboardChart, chartKind, chartCurrency, dataRows, shaded } = node.props
  const points = parseChartRows(dataRows ?? '')

  const format = chartCurrency
    ? { kind: 'currency' as const, units: 'minor' as const, currency: chartCurrency }
    : undefined

  return el(
    'section',
    { class: 'chart-panel' },
    node.props.bareData ? undefined : el('h3', {}, text),
    el('div', {
      class: 'chart',
      role: 'img',
      'aria-label': text,
      'data-chart': chartKind ?? 'line',
      'data-chart-currency': chartCurrency || undefined,
      'data-chart-source': dashboardChart,
      'data-chart-shaded': shaded ? '' : undefined,
      'data-points': JSON.stringify(points),
    }),
    el(
      'details',
      {},
      el('summary', {}, 'View chart data'),
      el(
        'dl',
        { class: 'chart-data', 'data-chart-data': '' },
        ...points.flatMap(({ label, value }) => [
          el('dt', {}, label),
          el('dd', {}, formatRecordValue(format ? Math.round(value) : value, format)),
        ]),
      ),
    ),
    el('ul', { class: 'export-chart-legend', 'data-chart-legend': '', hidden: true }),
    el('p', { class: 'export-chart-empty', 'data-chart-empty': '', hidden: true }),
  )
}

export function renderDataTable(node: LayoutNode, context: RenderContext) {
  const { text, description, dataRows, dashboardTable, bareData } = node.props
  const recordCards = Boolean(bareData && dashboardTable === 'manual')
  const subtitle = description ? el('p', { class: 'muted' }, description) : undefined

  const source = parseTableRows(dataRows ?? '')
  const columns = splitTableColumns(source.headers, node.props.tableDetailColumns ?? '')
  const showDetails = recordCards && node.props.tableRowDetails
  const data = showDetails ? selectTableColumns(source, columns.list) : source

  const rowDetails = showDetails
    ? {
        rows: source.rows.map((row) =>
          tableRecordDetail(source.headers, row, columns, node.props.tableWideSummaryField),
        ),
        summaryColumns: node.props.tableSummaryColumnCount,
        detailColumns: node.props.tableDetailColumnCount,
      }
    : undefined

  const dashboardRows = dashboardTable === 'channels' ? context.dashboardRows : undefined
  const channels = dashboardRows && getDashboardReport(dashboardRows, 'all', 'Overview').channels
  const headers = channels ? ['Channel', 'Sessions', 'Orders', 'Conversion %'] : data.headers

  const rows = channels
    ? channels.map(([channel, { sessions, orders }]) => [
        channel,
        String(sessions),
        String(orders),
        conversion(sessions, orders)?.toFixed(2) ?? '—',
      ])
    : data.rows

  return el(
    'section',
    { class: 'data-panel', 'data-record-cards': recordCards ? '' : undefined },
    bareData ? undefined : el('h3', {}, text),
    bareData ? undefined : subtitle,
    ...renderTable(headers, rows, {
      caption: text,
      dynamic: channels ? 'channels' : undefined,
      searchColumns: node.props.tableSearchColumns,
      recordCards,
      statusFilters: node.props.tableStatusFilters !== false,
      rowDetails,
    }),
  )
}
