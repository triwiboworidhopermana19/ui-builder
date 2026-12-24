import type { RuntimeContext } from '../types.ts'

type TableSearchContext = Pick<
  RuntimeContext,
  'root' | 'list' | 'arrival' | 'arrivalFor' | 'inputs' | 'cancelSearch'
>

type SortDirection = 'ascending' | 'descending'

export function createTableSearch({
  root,
  list,
  arrival,
  arrivalFor,
  inputs,
  cancelSearch,
}: TableSearchContext) {
  const tables = list<HTMLTableElement>(root, '[data-data-table]')
  const tablePanels = list(root, '[data-table-panel]')
  const tableQueries = new WeakMap<HTMLTableElement, string>()
  const tableStatuses = new WeakMap<HTMLTableElement, string | undefined>()

  function filterTable(table: HTMLTableElement, query = tableQueries.get(table) ?? '') {
    const body = table.tBodies[0]

    if (!body) {
      return
    }

    const needle = query.trim().toLowerCase()
    const status = tableStatuses.get(table)
    tableQueries.set(table, needle)
    const rows = list<HTMLTableRowElement>(body, 'tr')

    for (const row of rows) {
      const cells = table.hasAttribute('data-dashboard-table') ? [row.cells[0]] : [...row.cells]
      const matchesStatus = !status || row.dataset.statusKey === status
      row.hidden =
        !matchesStatus || !cells.some((cell) => cell?.textContent?.toLowerCase().includes(needle))
    }

    const empty = table
      .closest('[data-record-cards]')
      ?.querySelector<HTMLElement>('[data-record-filter-empty]')
    if (empty && table.parentElement) {
      const hasResults = rows.some((row) => !row.hidden)
      table.parentElement.hidden = !hasResults
      empty.hidden = hasResults
    }
  }

  function tableForSearch(input: HTMLInputElement) {
    const target = input.dataset.target
    if (target) {
      const panel = tablePanels.find((item) => item.dataset.tablePanel === target)

      return panel?.querySelector('table') ?? undefined
    }

    return input.closest('[data-table-panel]')?.querySelector('table') ?? tables[0]
  }

  function restoreQuery(table: HTMLTableElement) {
    const query = tableQueries.get(table)

    if (query !== undefined) {
      filterTable(table, query)
    }
  }

  function searchTable(input: HTMLInputElement) {
    const table = tableForSearch(input)

    if (table) {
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

    for (const input of list<HTMLInputElement>(root, '[data-search="table"]')) {
      if (tableForSearch(input) !== table) {
        continue
      }

      cancelSearch(input)
      input.value = ''
    }

    filterTable(table, '')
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

  for (const panel of tablePanels) {
    if (!arrival || !arrivalFor(panel.dataset.tablePanel, 'search')) {
      continue
    }

    const panelTables = list<HTMLTableElement>(panel, '[data-data-table]').filter(
      (table) => table.closest('[data-table-panel]') === panel,
    )

    for (const table of panelTables) {
      filterTable(table, arrival.value)
    }

    for (const input of list<HTMLInputElement>(root, '[data-search="table"]')) {
      const table = tableForSearch(input)

      if (table && panelTables.includes(table)) {
        input.value = arrival.value
      }
    }
  }

  return { searchTable, restoreQuery, selectStatus, clearFilters, sortColumn, sortRecords }
}
