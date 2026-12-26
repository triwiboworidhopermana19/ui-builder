import type {} from '@ui-builder/dashboard/container'
import { computed, inject, provide, reactive, ref, type ComputedRef, type InjectionKey } from 'vue'
import { dashboardThemes } from '@ui-builder/dashboard/dashboardTheme'
import type { ContainerStyle } from '@ui-builder/core/containerStyle'
import type { DashboardView } from '@ui-builder/dashboard/dashboardOptions'
import { useDashboardReport } from './useDashboardReport'
import { useStoredPreference } from '@ui-builder/vue-runtime/preferences'

function createDashboard(settings: Partial<ContainerStyle>) {
  const { view, period, report, periodLabel, metrics, trend, conversionTrend } = useDashboardReport(
    () => settings.dashboardRows ?? '',
    () => settings.dashboardInitialPeriod ?? 'all',
  )

  const channels = computed(() => report.value.channels)

  const palette = computed(() => {
    const preset = dashboardThemes[settings.dashboardTheme ?? 'dark']

    return {
      accent: settings.dashboardAccent ?? preset.accent,
      text: settings.dashboardText ?? preset.text,
      chartColors: 'chartColors' in preset ? preset.chartColors : undefined,
    }
  })

  const labels = ref<Record<DashboardView, string>>({
    Overview: 'Overview',
    Traffic: 'Traffic',
    Orders: 'Orders',
  })

  return {
    view,
    period,
    report,
    periodLabel,
    metrics,
    channels,
    trend,
    conversionTrend,
    palette,
    labels,
  }
}

export const dashboardKey: InjectionKey<
  ComputedRef<ReturnType<typeof createDashboard> | undefined>
> = Symbol('dashboard')

interface CompactSidebarPreferences {
  design: string
  openDrawer: string
}

export const sidebarPreferencesKey: InjectionKey<{
  desktopDesign: string
  desktopPreview: string
  mobile: CompactSidebarPreferences
  tablet: CompactSidebarPreferences
}> = Symbol('sidebar preferences')

export function provideSidebarPreferences(scope?: string) {
  const suffix = scope ? `:${scope}` : ''
  const compactKey = `ui-builder:compact-sidebar${suffix}`

  function compactPreferences(device: 'mobile' | 'tablet') {
    return {
      design: useStoredPreference(`${compactKey}:${device}:design`, `${compactKey}:design`),
      openDrawer: useStoredPreference(`${compactKey}:${device}:drawer`, `${compactKey}:drawer`),
    }
  }

  provide(
    sidebarPreferencesKey,
    reactive({
      desktopDesign: useStoredPreference(`ui-builder:desktop-sidebar${suffix}:design`),
      desktopPreview: useStoredPreference(`ui-builder:desktop-sidebar${suffix}:preview`),
      mobile: compactPreferences('mobile'),
      tablet: compactPreferences('tablet'),
    }),
  )
}

export function provideDashboard(settings: Partial<ContainerStyle>) {
  const parent = inject(dashboardKey, undefined)
  const own = createDashboard(settings)

  provide(
    dashboardKey,
    computed(() => (settings.layout === 'dashboard' ? own : parent?.value)),
  )
}

export function useDashboard() {
  return inject(dashboardKey, undefined)
}
