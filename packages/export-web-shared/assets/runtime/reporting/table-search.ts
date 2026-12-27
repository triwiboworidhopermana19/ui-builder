import { tableDateColumnIndex, tableDatePredicate, tableSearchColumnIndexes } from '../support.ts'
import { connectDatePresets, connectDateRange } from './table-date-controls.ts'
import type { TableDateFilter } from './support-types.ts'
import type { RuntimeContext } from '../types.ts'

type TableSearchContext = Pick<
  RuntimeContext,
  'root' | 'list' | 'arrival' | 'arrivalFor' | 'inputs' | 'cancelSearch' | 'listen'
>

type SortDirection = 'ascending' | 'descending'

interface BoundDateFilter {
  clear(): void
  value: TableDateFilter
}

function tableHeaders(table: HTMLTableElement) {
  return Array.from(
    table.tHead?.rows[0]?.cells ?? [],
    (cell) =>
      cell.querySelector('.record-column-name')?.textContent ??
      cell.textContent.trim().replace(/↕$/, '').trim(),
  )
}

function searchableCells(row: HTMLTableRowElement, indexes?: number[], firstColumnOnly = false) {
  if (indexes) {
    return indexes.map((index) => row.cells[index])
  }

  return firstColumnOnly ? [row.cells[0]] : [...row.cells]
}

function matchesDates(row: HTMLTableRowElement, predicates: ((values: string[]) => boolean)[]) {
  if (!predicates.length) {
    return true
  }

  const values = Array.from(row.cells, (cell) => cell.dataset.tableCellValue ?? cell.textContent)
  return predicates.every((matches) => matches(values))
}

export function createTableSearch({
  root,
  list,
  arrival,
  arrivalFor,
  inputs,
  cancelSearch,
  listen,
}: TableSearchContext) {
  const tables = list<HTMLTableElement>(root, '[data-data-table]')
  const tablePanels = list(root, '[data-table-panel]')
  const tableQueries = new WeakMap<HTMLTableElement, string>()
  const tableStatuses = new WeakMap<HTMLTableElement, string | undefined>()

  const dateFilters = new WeakMap<
    HTMLTableElement,
    { count: HTMLElement; filters: BoundDateFilter[] }
  >()

  function filterTable(table: HTMLTableElement, query = tableQueries.get(table) ?? '') {
    const body = table.tBodies[0]

    if (!body) {
      return
    }

    const needle = query.trim().toLowerCase()
    const status = tableStatuses.get(table)
    tableQueries.set(table, needle)
    const rows = list<HTMLTableRowElement>(body, 'tr')

    const dateFilter = dateFilters.get(table)
    const searchColumns = table.dataset.tableSearchColumns
    const headers = dateFilter || searchColumns ? tableHeaders(table) : []
    const searchIndexes = searchColumns
      ? tableSearchColumnIndexes(headers, searchColumns)
      : undefined
    const datePredicates =
      dateFilter?.filters
        .filter(({ value }) => value.through)
        .map(({ value }) => tableDatePredicate(headers, value)) ?? []
    const firstColumnOnly = table.hasAttribute('data-dashboard-table')

    for (const row of rows) {
      const cells = searchableCells(row, searchIndexes, firstColumnOnly)
      const matchesStatus = !status || row.dataset.statusKey === status
      row.hidden =
        !matchesStatus ||
        !matchesDates(row, datePredicates) ||
        (needle !== '' && !cells.some((cell) => cell?.textContent?.toLowerCase().includes(needle)))
    }

    const visibleCount = rows.filter((row) => !row.hidden).length
    if (dateFilter) {
      dateFilter.count.textContent = visibleCount + (visibleCount === 1 ? ' result' : ' results')
    }

    const empty = table
      .closest('[data-record-cards]')
      ?.querySelector<HTMLElement>('[data-record-filter-empty]')
    if (empty && table.parentElement) {
      const hasResults = visibleCount > 0
      table.parentElement.hidden = !hasResults
      empty.hidden = hasResults
    }
  }

  function tablesInPanel(panel: Element) {
    return tables.filter((table) => table.closest('[data-table-panel]') === panel)
  }

  function tablesForSearch(input: HTMLInputElement) {
    const target = input.dataset.target
    const panel = target
      ? tablePanels.find((item) => item.dataset.tablePanel === target)
      : input.closest('[data-table-panel]')

    return panel ? tablesInPanel(panel) : target ? [] : tables.slice(0, 1)
  }

  function restoreQuery(table: HTMLTableElement) {
    const query = tableQueries.get(table)

    if (query !== undefined) {
      filterTable(table, query)
    }
  }

  function searchTable(input: HTMLInputElement) {
    for (const table of tablesForSearch(input)) {
      filterTable(table, input.value)
    }
  }

  function selectStatus(button: HTMLElement) {
    const scope = button.closest('[data-record-cards]')
    const table = scope?.querySelector<HTMLTableElement>('[data-data-table]')

    if (!scope || !table) {
      return
    }

    setTableStatus(scope, table, button.dataset.tableStatusFilter)
    filterTable(table)
  }

  function setTableStatus(scope: Element, table: HTMLTableElement, status: string | undefined) {
    tableStatuses.set(table, status)

    for (const option of list(scope, '[data-table-status-filter]')) {
      option.setAttribute('aria-pressed', String(option.dataset.tableStatusFilter === status))
    }
  }

  function clearFilters(button: HTMLElement) {
    const scope = button.closest('[data-record-cards]')
    const table = scope?.querySelector<HTMLTableElement>('[data-data-table]')

    if (!scope || !table) {
      return
    }

    setTableStatus(scope, table, '')

    const searchTables = new Set([table])
    for (const input of list<HTMLInputElement>(root, '[data-search="table"]')) {
      const targets = tablesForSearch(input)
      if (!targets.includes(table)) {
        continue
      }

      cancelSearch(input)
      input.value = ''
      for (const target of targets) {
        searchTables.add(target)
      }
    }

    for (const filter of dateFilters.get(table)?.filters ?? []) {
      filter.clear()
    }

    for (const target of searchTables) {
      filterTable(target, '')
    }
    const focusTarget =
      scope.querySelector<HTMLElement>('[data-table-status-filter=""]') ?? table.parentElement
    focusTarget?.focus()
  }

  function sortColumn(button: HTMLElement) {
    const table = button.closest('table')
    const heading = button.closest('th')
    const header = table?.tHead

    if (!table || !header || !heading || !header.contains(heading)) {
      return
    }

    const columnCount = header.rows[0]?.cells.length ?? 0
    const index = inputs.index(button.dataset.sortColumn, columnCount)

    if (index === undefined || index !== heading.cellIndex) {
      return
    }

    const direction = heading.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending'
    applySort(table, index, direction)
  }

  function sortRecords(select: HTMLSelectElement) {
    const table = select
      .closest('.table-scroll')
      ?.querySelector<HTMLTableElement>('[data-data-table]')

    if (!table) {
      return
    }

    if (!select.value) {
      applySort(table)

      return
    }

    const [column, direction] = select.value.split(':')
    const index = inputs.index(column, table.tHead?.rows[0]?.cells.length ?? 0)

    if (index === undefined || (direction !== 'ascending' && direction !== 'descending')) {
      return
    }

    applySort(table, index, direction)
  }

  function applySort(table: HTMLTableElement, index?: number, direction?: SortDirection) {
    const body = table.tBodies[0]

    if (!body) {
      return
    }

    list(table, '[aria-sort]').forEach((cell) => cell.removeAttribute('aria-sort'))
    const heading = index === undefined ? undefined : table.tHead?.rows[0]?.cells[index]

    if (heading && direction) {
      heading.setAttribute('aria-sort', direction)
    }

    const select = table.parentElement?.querySelector<HTMLSelectElement>('[data-record-sort]')

    if (select) {
      select.value = heading ? `${index}:${direction}` : ''
    }

    const rows = list<HTMLTableRowElement>(body, 'tr')
    const multiplier = direction === 'descending' ? -1 : 1
    rows.sort((a, b) => {
      if (heading && index !== undefined) {
        const left = a.cells[index]?.textContent ?? ''
        const right = b.cells[index]?.textContent ?? ''
        const comparison = left.localeCompare(right, undefined, { numeric: true }) * multiplier

        if (comparison) {
          return comparison
        }
      }

      return Number(a.dataset.recordIndex ?? 0) - Number(b.dataset.recordIndex ?? 0)
    })
    body.append(...rows)
  }

  function connectDateFilter(picker: HTMLElement) {
    const scope = picker.closest('[data-table-panel]')
    if (!scope) {
      return
    }

    const { tableDateFilter: column = '', dateTimeZone, dateStatuses } = picker.dataset
    const targets = tablesInPanel(scope).filter(
      (table) => tableDateColumnIndex(tableHeaders(table), column) >= 0,
    )
    const range = picker.hasAttribute('data-table-date-range')
    const value: TableDateFilter = {
      column,
      from: '',
      through: '',
      statuses: dateStatuses ?? '',
      timeZone: range ? dateTimeZone || 'UTC' : undefined,
    }
    const apply = (from: string, through: string) => {
      value.from = from
      value.through = through
      targets.forEach((table) => filterTable(table))
    }
    const connect = range ? connectDateRange : connectDatePresets
    const controls = connect(picker, listen, apply)
    if (!controls) {
      return
    }

    const filter = {
      value,
      clear: () => {
        controls.clear()
        apply('', '')
      },
    }

    for (const table of targets) {
      registerDateFilter(table, filter)
    }
    controls.initialize()
  }

  function registerDateFilter(table: HTMLTableElement, filter: BoundDateFilter) {
    const existing = dateFilters.get(table)
    if (existing) {
      existing.filters.push(filter)
      return
    }

    const results = table.closest('.data-panel')
    if (!results) {
      return
    }

    const count = table.ownerDocument.createElement('p')
    count.className = 'table-date-result-count'
    count.setAttribute('role', 'status')
    const before = results.querySelector('.record-status-filters, .table-scroll')
    results.insertBefore(count, before)
    dateFilters.set(table, { count, filters: [filter] })
  }

  list(root, '[data-table-date-filter]').forEach(connectDateFilter)

  for (const panel of tablePanels) {
    if (!arrival || !arrivalFor(panel.dataset.tablePanel, 'search')) {
      continue
    }

    const panelTables = tablesInPanel(panel)

    for (const table of panelTables) {
      filterTable(table, arrival.value)
    }

    for (const input of list<HTMLInputElement>(root, '[data-search="table"]')) {
      if (tablesForSearch(input).some((table) => panelTables.includes(table))) {
        input.value = arrival.value
      }
    }
  }

  return { searchTable, restoreQuery, selectStatus, clearFilters, sortColumn, sortRecords }
}
