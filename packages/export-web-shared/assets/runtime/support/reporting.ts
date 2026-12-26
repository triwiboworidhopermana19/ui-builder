import { dashboardThemes as themes } from '@ui-builder/dashboard/dashboardTheme'
import type { ReportingSupport } from '../reporting/support-types.ts'

export {
  conversion,
  formatDashboardRange,
  formatDashboardComparison,
  formatDashboardTarget,
  getDashboardReport,
  readDashboardRecords,
} from '@ui-builder/dashboard/dashboardData'
export { formatRecordValue } from '@ui-builder/dashboard/recordFormat'
export {
  chartValueFormatters,
  createAnalyticsChartOptions,
  defaultChartColors,
} from '@ui-builder/dashboard/analyticsChartOptions'

export const dashboardThemes: ReportingSupport['dashboardThemes'] = themes
