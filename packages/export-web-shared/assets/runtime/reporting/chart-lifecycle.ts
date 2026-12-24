import {
  chartValueFormatters,
  createAnalyticsChartOptions,
  dashboardThemes,
  defaultChartColors,
} from '../support.ts'
import type { RuntimeContext } from '../types.ts'

type ChartPoint = { label: string; value: number }

interface Chart {
  setOption(options: object, settings: { notMerge: boolean }): void
  dispose(): void
  resize(): void
}

type ChartHost = typeof globalThis & {
  echarts?: { init(node: HTMLElement, theme: null, options: { renderer: 'svg' }): Chart }
}

function chartPoints(value: unknown): ChartPoint[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter(
    (point: unknown): point is ChartPoint =>
      typeof point === 'object' &&
      point !== null &&
      'label' in point &&
      typeof point.label === 'string' &&
      point.label.trim() !== '' &&
      'value' in point &&
      typeof point.value === 'number' &&
      Number.isFinite(point.value),
  )
}

export function createChartLifecycle(make: RuntimeContext['make']) {
  const charts = new Map<HTMLElement, Chart>()
  let observer: ResizeObserver | undefined

  function resize(entries: ResizeObserverEntry[]) {
    for (const { target } of entries) {
      if (target instanceof HTMLElement && !target.hidden) {
        charts.get(target)?.resize()
      }
    }
  }

  function renderChart(node: HTMLElement, value: unknown) {
    const points = chartPoints(value)
    const dashboard = node.closest<HTMLElement>('[data-dashboard]')
    const currency = node.dataset.chartCurrency
    const showPercent = Boolean(dashboard) && node.dataset.chartSource === 'conversion'
    const formatters = chartValueFormatters(currency, showPercent)
    const { formatValue } = formatters

    const kind = node.dataset.chart
    const chartKind = kind === 'bar' || kind === 'donut' ? kind : 'line'
    const isDonut = chartKind === 'donut'
    const positivePoints = points.filter(({ value }) => value > 0)
    const hasPlot = (isDonut ? positivePoints : points).length > 0

    const details = node.parentElement?.querySelector('[data-chart-data]')
    details?.parentElement?.toggleAttribute('hidden', points.length === 0)
    details?.replaceChildren(
      ...points.flatMap(({ label, value: pointValue }) => [
        make('dt', label),
        make('dd', formatValue(pointValue)),
      ]),
    )

    const empty = node.parentElement?.querySelector<HTMLElement>('[data-chart-empty]')
    if (empty) {
      empty.hidden = hasPlot
      empty.textContent = isDonut
        ? 'Add positive values to display the breakdown.'
        : 'No chart data for this period.'
    }

    const legend = node.parentElement?.querySelector<HTMLElement>('[data-chart-legend]')
    if (legend) {
      legend.hidden = !isDonut || !hasPlot
    }

    node.hidden = !hasPlot

    const { echarts } = globalThis as ChartHost
    if (!echarts || !hasPlot) {
      return
    }

    const styles = getComputedStyle(node)
    const accent = styles.getPropertyValue('--accent').trim() || '#246346'
    const ink = styles.getPropertyValue('--dash-text').trim() || '#52635a'

    const theme = dashboard?.dataset.dashboardTheme ?? 'dark'
    const palette = Object.hasOwn(dashboardThemes, theme)
      ? dashboardThemes[theme].chartColors
      : undefined
    const colors = [accent, ...(palette ?? defaultChartColors)]

    if (isDonut && legend) {
      legend.replaceChildren(
        ...positivePoints.map(({ label }, index) => {
          const item = make('li')
          const swatch = make('span')
          swatch.style.backgroundColor = colors[index % colors.length]
          item.append(swatch, label)
          return item
        }),
      )
    }

    let chart = charts.get(node)
    if (!chart) {
      chart = echarts.init(node, null, { renderer: 'svg' })
      charts.set(node, chart)
      observer ??= new ResizeObserver(resize)
      observer.observe(node)
    }

    const options = createAnalyticsChartOptions({
      rows: points,
      chartKind,
      title: node.getAttribute('aria-label') || 'Chart',
      accent,
      ink,
      colors,
      shaded: Boolean(dashboard) || node.hasAttribute('data-chart-shaded'),
      ...formatters,
    })
    chart.setOption(options, { notMerge: true })
  }

  function dispose() {
    observer?.disconnect()
    charts.forEach((chart) => chart.dispose())
    charts.clear()
  }

  return { renderChart, dispose }
}
