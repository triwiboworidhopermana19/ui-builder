import { formatRecordValue } from './record-format.ts'

type ChartPoint = { label: string; value: number }

export const defaultChartColors = ['#57c9a4', '#e8a563', '#8b93eb', '#de85a1', '#73bcde']

const number = new Intl.NumberFormat()
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat(undefined, {
  notation: 'compact',
  maximumSignificantDigits: 3,
})

export function chartValueFormatters(currency: string | undefined, showPercent: boolean) {
  function formatValue(value: number) {
    if (currency) {
      return formatRecordValue(Math.round(value), { kind: 'currency', units: 'minor', currency })
    }

    return showPercent ? percent.format(value / 100) : number.format(value)
  }

  return {
    formatValue,
    formatAxisValue:
      showPercent || currency ? formatValue : (value: number) => compact.format(value),
  }
}

interface AnalyticsChartOptionInput {
  rows: ChartPoint[]
  chartKind: 'line' | 'bar' | 'donut'
  title: string
  accent: string
  ink: string
  colors: readonly string[]
  shaded: boolean
  formatValue: (value: number) => string
  formatAxisValue: (value: number) => string
}

export function createAnalyticsChartOptions({
  rows,
  chartKind,
  title,
  accent,
  ink,
  colors,
  shaded,
  formatValue,
  formatAxisValue,
}: AnalyticsChartOptionInput) {
  const common = {
    animation: false,
    color: [...colors],
    tooltip: {
      renderMode: 'richText' as const,
      confine: true,
      valueFormatter: (value: unknown) => (typeof value === 'number' ? formatValue(value) : ''),
    },
  }

  if (chartKind === 'donut') {
    return {
      ...common,
      tooltip: { ...common.tooltip, trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: ['55%', '82%'],
          label: { show: false },
          itemStyle: { borderRadius: 5 },
          padAngle: 2,
          data: rows
            .filter(({ value }) => value > 0)
            .map(({ label, value }) => ({ name: label, value })),
        },
      ],
    }
  }

  return {
    ...common,
    tooltip: { ...common.tooltip, trigger: 'axis' },
    grid: { left: 0, right: 12, top: 14, bottom: 8, outerBoundsMode: 'same' },
    xAxis: {
      type: 'category',
      boundaryGap: true,
      data: rows.map(({ label }) => label),
      axisLabel: { color: ink, fontSize: 11, hideOverlap: true, overflow: 'truncate', width: 65 },
      axisLine: { lineStyle: { color: ink + '35' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      axisLabel: {
        color: ink,
        fontSize: 11,
        formatter: formatAxisValue,
      },
      splitLine: { lineStyle: { color: ink + '20', type: 'dashed' } },
    },
    series: [
      {
        name: title,
        type: chartKind,
        data: rows.map(({ value }) => value),
        smooth: true,
        showSymbol: rows.length < 2,
        lineStyle: { width: 3 },
        areaStyle: shaded
          ? {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: accent + '65' },
                  { offset: 1, color: accent + '05' },
                ],
              },
            }
          : undefined,
        barMaxWidth: 28,
      },
    ],
  }
}
