import { createChartLifecycle } from './reporting/chart-lifecycle.ts'
import { createDashboardRefresh } from './reporting/dashboard-refresh.ts'
import { createTableSearch } from './reporting/table-search.ts'
import type { RuntimeContext } from './types.ts'

interface RecordField {
  label: string
  value: string
  fullWidth?: boolean
}

interface RecordDetails {
  label: string
  title: string
  summary: RecordField[]
  details: RecordField[]
}

function isRecordField(value: unknown): value is RecordField {
  return (
    typeof value === 'object' &&
    value !== null &&
    'label' in value &&
    typeof value.label === 'string' &&
    'value' in value &&
    typeof value.value === 'string' &&
    (!('fullWidth' in value) || typeof value.fullWidth === 'boolean')
  )
}

function isRecordDetails(value: unknown): value is RecordDetails {
  return (
    typeof value === 'object' &&
    value !== null &&
    'label' in value &&
    typeof value.label === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'summary' in value &&
    Array.isArray(value.summary) &&
    value.summary.every(isRecordField) &&
    'details' in value &&
    Array.isArray(value.details) &&
    value.details.every(isRecordField)
  )
}

function filterWorkspaceReports(input: HTMLInputElement) {
  const panel = input.closest('[popover]')
  const query = input.value.trim().toLowerCase()
  let matched = false

  for (const button of panel?.querySelectorAll<HTMLButtonElement>('[data-dashboard-view]') ?? []) {
    const visible = (button.textContent ?? '').toLowerCase().includes(query)
    button.hidden = !visible
    matched ||= visible
  }

  panel?.querySelector('[data-workspace-no-results]')?.toggleAttribute('hidden', matched)
}

export default function mountReporting({
  root,
  signal,
  listen,
  list,
  make,
  data,
  onClick,
  onSearch,
  cancelSearch,
  arrival,
  arrivalFor,
  inputs,
  closeSidebar,
}: RuntimeContext) {
  const { searchTable, restoreQuery, selectStatus, clearFilters, sortColumn, sortRecords } =
    createTableSearch({ root, list, arrival, arrivalFor, inputs, cancelSearch, listen })

  const charts = createChartLifecycle(make)

  const { updateDashboard } = createDashboardRefresh({
    list,
    make,
    data,
    inputs,
    renderChart: charts.renderChart,
    restoreQuery,
  })

  for (const dashboard of list(root, '[data-dashboard]')) {
    const period =
      arrival && arrivalFor(dashboard.dataset.dashboardId, 'period')
        ? inputs.period(arrival.value)
        : undefined
    if (period) {
      dashboard.dataset.initialPeriod = period
      list<HTMLSelectElement>(dashboard, '[data-dashboard-period]')
        .filter((select) => select.closest('[data-dashboard]') === dashboard)
        .forEach((select) => {
          select.value = period
        })
    }

    updateDashboard(dashboard)
  }

  list(root, '[data-chart]').forEach((node) => {
    if (
      !node.closest('[data-dashboard]') ||
      !node.dataset.chartSource ||
      node.dataset.chartSource === 'manual'
    ) {
      charts.renderChart(node, data<unknown>(node.dataset.points, []))
    }
  })
  onClick('[data-sort-column], [data-dashboard-view]', (node) => {
    const { dataset } = node

    if ('sortColumn' in dataset) {
      return sortColumn(node)
    }

    const dashboard = node.closest<HTMLElement>('[data-dashboard]')
    const view = inputs.view(dataset.dashboardView)

    if (!dashboard || !view) {
      return
    }

    dashboard.dataset.view = view
    node.closest<HTMLElement>('.dashboard-workspace-popup[popover]')?.hidePopover()
    updateDashboard(dashboard)
    closeSidebar(node.closest('[data-sidebar]'))
    const panel = dashboard.querySelector<HTMLElement>(`[data-dashboard-report-view="${view}"]`)
    if (panel) {
      panel.focus({ preventScroll: true })
      dashboard.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  })
  listen(root, 'input', (event) => {
    const input = event.target
    if (input instanceof HTMLInputElement && input.matches('[data-workspace-search]')) {
      filterWorkspaceReports(input)
    }
  })
  onClick('[data-table-status-filter]', selectStatus)
  onClick('[data-clear-table-filters]', clearFilters)
  onClick('[data-open-record-details]', (trigger) => {
    const dialog = trigger
      .closest('[data-record-cards]')
      ?.querySelector<HTMLDialogElement>('.record-details-dialog')

    if (!dialog || dialog.open) {
      return
    }

    const record = data<unknown>(trigger.dataset.openRecordDetails, null)

    if (!isRecordDetails(record)) {
      return
    }

    dialog.setAttribute('aria-label', record.title)
    const label = dialog.querySelector('[data-record-detail-label]')
    const title = dialog.querySelector('[data-record-detail-title]')

    if (label) {
      label.textContent = record.label
    }
    if (title) {
      title.textContent = record.title
    }

    renderRecordFields(dialog.querySelector('[data-record-detail-summary]'), record.summary, make)
    renderRecordFields(dialog.querySelector('[data-record-detail-extra]'), record.details, make)
    trigger.focus({ preventScroll: true })
    dialog.showModal()
    dialog.scrollTop = 0
  })
  onClick('[data-close-record-details]', (button) => {
    button.closest('dialog')?.close()
  })

  listen(root, 'change', (event) => {
    const target = event.target

    if (!(target instanceof HTMLSelectElement)) {
      return
    }
    if (target.matches('[data-record-sort]')) {
      return sortRecords(target)
    }
    if (target.matches('[data-dashboard-period]')) {
      const dashboard = target.closest<HTMLElement>('[data-dashboard]')

      if (dashboard) {
        updateDashboard(dashboard)
      }
    }
  })
  onSearch('table', searchTable)
  signal.addEventListener('abort', charts.dispose)
}

function renderRecordFields(
  target: Element | null,
  fields: RecordField[],
  make: RuntimeContext['make'],
) {
  target?.replaceChildren(
    ...fields.map(({ label, value, fullWidth }) => {
      const field = make('div')

      if (fullWidth === true) {
        field.setAttribute('data-full-width', '')
      }

      field.append(make('dt', label), make('dd', value))

      return field
    }),
  )
}
