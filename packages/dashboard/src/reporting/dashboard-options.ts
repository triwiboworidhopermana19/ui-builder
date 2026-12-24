export const dashboardViews = ['Overview', 'Traffic', 'Orders'] as const
export type DashboardView = (typeof dashboardViews)[number]

export const dashboardPeriods = [
  { value: 'all', label: 'All available dates' },
  { value: '28', label: 'Last 28 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '7', label: 'Last 7 days' },
] as const
export type DashboardPeriod = (typeof dashboardPeriods)[number]['value']
