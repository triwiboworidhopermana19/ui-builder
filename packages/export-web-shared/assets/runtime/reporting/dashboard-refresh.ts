import {
  conversion,
  formatDashboardRange,
  getDashboardReport,
  readDashboardRecords,
} from '../support.ts'
import type { DashboardView, RuntimeContext } from '../types.ts'
import type { DashboardReport, DashboardTotals } from './support-types.ts'

interface DashboardContext extends Pick<RuntimeContext, 'list' | 'make' | 'data' | 'inputs'> {
  renderChart(this: void, node: HTMLElement, value: unknown): void
  restoreQuery(this: void, table: HTMLTableElement): void
}

export function createDashboardRefresh({
  list,
  make,
  data,
  inputs,
  renderChart,
  restoreQuery,
}: DashboardContext) {
  const shortDate = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const date = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const numeric = new Intl.NumberFormat()
  const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 2 })

  function renderMetrics(dashboard: HTMLElement, { sessions, orders }: DashboardTotals) {
    const rate = conversion(sessions, orders)

    const metrics: Record<string, string> = {
      sessions: numeric.format(sessions),
      orders: numeric.format(orders),
      conversion: rate === undefined ? '—' : percent.format(rate / 100),
    }
    list(dashboard, '[data-metric]').forEach((node) => {
      const metric = node.dataset.metric

      if (metric && Object.hasOwn(metrics, metric)) {
        node.textContent = metrics[metric]
      }
    })
  }

  function renderTables(dashboard: HTMLElement, channels: DashboardReport['channels']) {
    list<HTMLTableElement>(dashboard, '[data-dashboard-table]').forEach((table) => {
      const body = table.tBodies?.[0]

      if (!body) {
        return
      }

      body.replaceChildren(
        ...channels.map(([label, row]) => {
          const tr = make('tr')
          tr.append(
            ...[
              label,
              row.sessions,
              row.orders,
              conversion(row.sessions, row.orders)?.toFixed(2) ?? '—',
            ].map((item) => make('td', String(item))),
          )

          return tr
        }),
      )
      restoreQuery(table)
    })
  }

  function renderCharts(
    dashboard: HTMLElement,
    { channels, daily, conversionTrend, metric }: DashboardReport,
  ) {
    list(dashboard, '[data-chart]').forEach((node) => {
      const source = node.dataset.chartSource

      if (!source || source === 'manual') {
        return
      }

      if (source === 'conversion') {
        const points = conversionTrend.map(({ date: day, value }) => ({
          label: shortDate.format(Date.parse(day)),
          value,
        }))
        renderChart(node, points)

        return
      }

      const groups = source === 'channels' ? channels : daily

      const points = groups.map(([key, row]) => ({
        label: source === 'channels' ? key : shortDate.format(Date.parse(key)),
        value: row[metric],
      }))
      renderChart(node, points)
    })
  }

  function updateDashboard(dashboard: HTMLElement) {
    const rows = readDashboardRecords(data<unknown>(dashboard.dataset.dashboard, []))

    const period =
      inputs.period(dashboard.querySelector<HTMLSelectElement>('[data-dashboard-period]')?.value) ??
      inputs.period(dashboard.dataset.initialPeriod) ??
      'all'

    const view = inputs.view(dashboard.dataset.view) ?? 'Overview'
    const report = getDashboardReport(rows, period, view)

    refreshNavigation(dashboard, view)
    const periodLabel = formatDashboardRange(report.range, date)
    list(dashboard, '[data-reporting-period]').forEach((node) => {
      node.textContent = periodLabel
    })
    renderMetrics(dashboard, report.totals)
    renderTables(dashboard, report.channels)
    renderCharts(dashboard, report)
  }

  function refreshNavigation(dashboard: HTMLElement, view: DashboardView) {
    let label: string = view

    for (const link of list(dashboard, '[data-dashboard-nav-link]')) {
      const active = link.dataset.dashboardView === view
      link.setAttribute('aria-pressed', String(active))

      if (active) {
        label = link.textContent?.trim() || view
        link.setAttribute('aria-current', 'page')
      } else {
        link.removeAttribute('aria-current')
      }
    }

    for (const breadcrumb of list(dashboard, '.export-dashboard-breadcrumbs')) {
      const current = breadcrumb.querySelector('[data-dashboard-current]')
      if (current) {
        current.textContent = label
      }

      const atOverview = view === 'Overview'
      breadcrumb.querySelector('button')?.toggleAttribute('hidden', atOverview)
      breadcrumb
        .querySelector('[data-dashboard-breadcrumb-label]')
        ?.toggleAttribute('hidden', !atOverview)
    }
  }

  return { updateDashboard }
}
