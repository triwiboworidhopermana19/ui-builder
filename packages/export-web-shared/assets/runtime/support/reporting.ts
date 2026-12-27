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
export {
  calendarDate,
  tableDateColumnIndex,
  tableDateCutoff,
  tableDatePredicate,
  tableDateRangeError,
  tableSearchColumnIndexes,
} from '@ui-builder/dashboard/analyticsData'
export { formatRecordValue } from '@ui-builder/dashboard/recordFormat'
export {
  chartValueFormatters,
  createAnalyticsChartOptions,
  defaultChartColors,
} from '@ui-builder/dashboard/analyticsChartOptions'

export const dashboardThemes: ReportingSupport['dashboardThemes'] = themes
