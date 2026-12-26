import * as v from 'valibot'
import { hexColorSchema, numberBetween } from '@ui-builder/core/validation'
import { sampleDashboardData } from './dashboard-data.ts'
import {
  dashboardPeriods,
  dashboardViews,
  type DashboardPeriod,
  type DashboardView,
} from './dashboard-options.ts'
import { dashboardThemes, dashboardGlassControls, type DashboardTheme } from './dashboard-theme.ts'

export interface DashboardContainerStyle {
  dashboardBackground?: string | null
  dashboardSurface?: string | null
  dashboardText?: string | null
  dashboardAccent?: string | null
  dashboardTheme?: DashboardTheme
  dashboardNavigation?: 'side' | 'top'
  dashboardInitialPeriod?: DashboardPeriod
  dashboardReportView?: DashboardView
  dashboardRows?: string
  dashboardGlassOpacity?: number
  dashboardDrawerOpacity?: number
  dashboardDrawerBlur?: number
}

declare module '@ui-builder/core/containerStyle' {
  interface FeatureContainerLayouts {
    dashboard: true
    dashboardCards: true
    dashboardInsights: true
    chartPanel: true
    tablePanel: true
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Register the dashboard container fields.
  interface FeatureContainerStyle extends DashboardContainerStyle {}
}

function glassSettingSchema(key: keyof typeof dashboardGlassControls) {
  const { defaultValue, max } = dashboardGlassControls[key]

  return v.optional(v.pipe(numberBetween(0, max), v.integer()), defaultValue)
}

const dashboardColorSchema = v.nullish(hexColorSchema, null)

export const dashboardSectionEntries = {
  dashboardReportView: v.optional(v.picklist(dashboardViews)),
}

export const dashboardStyleSchema = v.object({
  dashboardNavigation: v.optional(v.picklist(['side', 'top'])),
  dashboardInitialPeriod: v.optional(v.picklist(dashboardPeriods.map(({ value }) => value))),
  dashboardGlassOpacity: glassSettingSchema('dashboardGlassOpacity'),
  dashboardDrawerOpacity: glassSettingSchema('dashboardDrawerOpacity'),
  dashboardDrawerBlur: glassSettingSchema('dashboardDrawerBlur'),
  dashboardTheme: v.optional(v.picklist(Object.keys(dashboardThemes) as DashboardTheme[]), 'dark'),
  dashboardRows: v.optional(v.string(), sampleDashboardData),
  dashboardBackground: dashboardColorSchema,
  dashboardSurface: dashboardColorSchema,
  dashboardText: dashboardColorSchema,
  dashboardAccent: dashboardColorSchema,
})
