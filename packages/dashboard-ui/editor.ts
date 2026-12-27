import AnalyticsChartBlock from './src/charts/AnalyticsChartBlock.vue'
import StoreDashboardBlock from './src/blocks/StoreDashboardBlock.vue'
import DashboardBreadcrumbsBlock from './src/blocks/DashboardBreadcrumbsBlock.vue'
import DashboardDateFilterBlock from './src/blocks/DashboardDateFilterBlock.vue'
import DashboardHeaderBlock from './src/blocks/DashboardHeaderBlock.vue'
import DashboardNavLinkBlock from './src/blocks/DashboardNavLinkBlock.vue'
import DashboardPeriodBlock from './src/blocks/DashboardPeriodBlock.vue'
import DashboardSidebarBlock from './src/blocks/DashboardSidebarBlock.vue'
import DashboardSummaryBlock from './src/blocks/DashboardSummaryBlock.vue'
import DashboardWorkspaceBarBlock from './src/blocks/DashboardWorkspaceBarBlock.vue'
import DataTableBlock from './src/blocks/DataTableBlock.vue'
import MetricBlock from './src/blocks/MetricBlock.vue'
import MetricValueBlock from './src/blocks/MetricValueBlock.vue'
import MetricComparisonBlock from './src/blocks/MetricComparisonBlock.vue'
import RankedListBlock from './src/blocks/RankedListBlock.vue'
import TableSearchBlock from './src/blocks/TableSearchBlock.vue'
import TableDateRangePickerBlock from './src/blocks/TableDateRangePickerBlock.vue'
import TableDatePickerBlock from './src/blocks/TableDatePickerBlock.vue'
import TargetProgressBlock from './src/blocks/TargetProgressBlock.vue'

export const dashboardBlockComponents = {
  chart: AnalyticsChartBlock,
  dashboard: StoreDashboardBlock,
  dashboardBreadcrumbs: DashboardBreadcrumbsBlock,
  dashboardDateFilter: DashboardDateFilterBlock,
  dashboardHeader: DashboardHeaderBlock,
  dashboardNavLink: DashboardNavLinkBlock,
  dashboardPeriod: DashboardPeriodBlock,
  dashboardSidebar: DashboardSidebarBlock,
  dashboardSummary: DashboardSummaryBlock,
  dashboardWorkspaceBar: DashboardWorkspaceBarBlock,
  dataTable: DataTableBlock,
  metric: MetricBlock,
  metricComparison: MetricComparisonBlock,
  metricValue: MetricValueBlock,
  rankedList: RankedListBlock,
  tableSearch: TableSearchBlock,
  tableDatePicker: TableDatePickerBlock,
  tableDateRangePicker: TableDateRangePickerBlock,
  targetProgress: TargetProgressBlock,
}
