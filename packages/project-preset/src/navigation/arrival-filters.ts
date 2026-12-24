import { dashboardPeriods } from '@ui-builder/dashboard/dashboardOptions'
import type { LayoutNode } from '@ui-builder/core/layout'
import { catalogCategories } from '@ui-builder/commerce/marketplaceLayers'

import type { ArrivalFilter } from '@ui-builder/core/pageArrival'

type Option = { value: string; label: string }
type Filter = Omit<ArrivalFilter, 'value'> & { label: string; options?: Option[] }

export function arrivalFilters(nodes: LayoutNode[]): Filter[] {
  return nodes.flatMap((node): Filter[] => {
    if (node.type !== 'container') return []
    const filters: Filter[] = []
    const name = node.name || node.props.text
    if (node.props.layout === 'catalog') {
      filters.push(
        {
          target: node.id,
          key: 'category',
          label: `${name || 'Catalog'} · Category`,
          options: [
            { value: '', label: 'Show all products' },
            ...catalogCategories(node).map((value) => ({ value, label: value })),
          ],
        },
        { target: node.id, key: 'search', label: `${name || 'Catalog'} · Search` },
      )
    }
    if (node.props.layout === 'tablePanel') {
      filters.push({ target: node.id, key: 'search', label: `${name || 'Data table'} · Search` })
    }
    if (node.props.layout === 'dashboard') {
      filters.push({
        target: node.id,
        key: 'period',
        label: `${name || 'Dashboard'} · Date range`,
        options: [...dashboardPeriods],
      })
    }
    return [...filters, ...arrivalFilters(node.children)]
  })
}
