import { ref, watch, type ComputedRef, type Ref } from 'vue'
import type { EChartsCoreOption } from 'echarts/core'

export function useAnalyticsChart(
  plot: Readonly<Ref<HTMLDivElement | null>>,
  options: ComputedRef<EChartsCoreOption>,
  donut: ComputedRef<boolean>,
) {
  const unavailable = ref(false)

  watch([plot, donut], async ([element, isDonut], _, onCleanup) => {
    unavailable.value = false

    if (!element) {
      return
    }

    let live = true
    let dispose: (() => void) | undefined

    onCleanup(() => {
      live = false
      dispose?.()
    })

    try {
      const { init } = await (isDonut ? import('./echarts-donut') : import('./echarts-cartesian'))

      if (!live) {
        return
      }

      const chart = init(element, undefined, { renderer: 'svg' })
      const update = watch(options, (value) => chart.setOption(value, { notMerge: true }), {
        immediate: true,
      })

      const observer = new ResizeObserver(() => chart.resize())
      observer.observe(element)

      dispose = () => {
        observer.disconnect()
        update()
        chart.dispose()
      }
    } catch {
      if (live) {
        unavailable.value = true
      }
    }
  })

  return unavailable
}
