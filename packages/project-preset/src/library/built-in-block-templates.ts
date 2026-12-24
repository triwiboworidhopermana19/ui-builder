import { commerceTemplates } from '@ui-builder/commerce/templates'
import {
  analyticsChartPanel,
  dataTablePanel,
  kpiCard,
  searchableTable,
} from '@ui-builder/dashboard/dashboardLayers'
import { analyticsOverview } from '@ui-builder/dashboard/analyticsOverview'
import { storeDashboard } from '@ui-builder/dashboard/storeDashboardTemplate'
import { landingTemplates } from '@ui-builder/landing-pages'
import { testimonialCarousel, testimonialGrid } from '@ui-builder/landing-pages/testimonials'

const { dailyDeals, ...storefrontTemplates } = commerceTemplates

export const blockTemplates = {
  dailyDeals,
  kpiCard,
  storeDashboard,
  analyticsOverview,
  analyticsChartPanel,
  dataTablePanel,
  searchableTable,
  testimonialGrid,
  testimonialCarousel,
  ...storefrontTemplates,
  ...landingTemplates,
}
