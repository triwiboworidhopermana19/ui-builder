<script setup lang="ts">
import { inlineIconPaths, navigationIconPaths } from '@ui-builder/core/navigationIcons'

const paths = {
  mark: inlineIconPaths.mark,
  product: inlineIconPaths.bag,
  ...navigationIconPaths,

  undo: 'M8 5 4 9l4 4 M4 9h8a4 4 0 0 1 0 8h-2',
  redo: 'm12 5 4 4-4 4 M16 9H8a4 4 0 0 0 0 8h2',
  import: 'M10 3v9m-3-3 3 3 3-3 M4 13v4h12v-4',
  save: 'M4 3h10l3 3v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M6 3v5h7V3 M6 17v-5h8v5',
  export: 'M10 12V3m-3 3 3-3 3 3 M4 13v4h12v-4',
  desktop: 'M3 4h14v10H3z M8 17h4 M10 14v3',
  tablet: 'M5 3h10v14H5z M9 14h2',
  mobile: 'M6.5 2.5h7v15h-7z M9 14.5h2',
  preview: 'M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5z M12 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  play: 'M7 4l9 6-9 6z',
  pause: 'M7 4v12 M13 4v12',
  library: 'M3 3h5v5H3z M12 3h5v5h-5z M3 12h5v5H3z M12 12h5v5h-5z',
  layers: 'm10 3 7 4-7 4-7-4 7-4z M3 10l7 4 7-4 M3 13l7 4 7-4',

  storeIcon: 'M3 8 5 3h10l2 5v2H3z M4 10v7h12v-7 M8 17v-4h4v4',
  storeSearch: 'M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0z m-1.5 4 4 4',
  deliveryLocation:
    'M15 8c0 3.5-5 8-5 8S5 11.5 5 8a5 5 0 1 1 10 0z M12 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  cartItems: 'M4 7h12l1 10H3L4 7z M7 8V6a3 3 0 0 1 6 0v2 M7 12h6',
  countdown: 'M10 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14z M10 6v4l3 2',
  orderTotals: 'M4 3h12v14H4z M7 6h6 M7 10h6 M7 14h3',
  checkoutForm: 'M4 3h12v14H4z M7 6h6 M7 9h6 M7 13l2 2 4-4',
  catalogCategory: 'M3 5h14 M6 10h8 M9 15h2',
  catalogResults: 'M3 5h14 M3 10h14 M3 15h7',
  productCategory: 'M3 6h8l6 4-6 4H3z M6 10h1',
  productReview: 'M10 2.4l2.2 4.5 5 .8-3.6 3.5.8 4.9-4.4-2.3-4.4 2.3.8-4.9-3.6-3.5 5-.8z',
  productPrice: 'M10 3v14 M13 6H9a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H7',
  productBuy: 'M4 7h12l1 10H3L4 7z M7 8V6a3 3 0 0 1 6 0v2 M8 12h4 M10 10v4',

  zoomIn: 'M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0z M11.5 11.5l4.5 4.5 M8 6v4 M6 8h4',
  zoomOut: 'M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0z M11.5 11.5l4.5 4.5 M6 8h4',
  fit: 'M7 3H3v4 M13 3h4v4 M3 13v4h4 M17 13v4h-4 M8 8h4v4H8z',
  pan: 'M7 10V5a1 1 0 0 1 2 0v3-4a1 1 0 0 1 2 0v4-3a1 1 0 0 1 2 0v4-2a1 1 0 0 1 2 0v5a5 5 0 0 1-5 5H9a4 4 0 0 1-3-2l-2-4a1 1 0 0 1 1.5-1.2L7 11z',

  search: 'M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0z m-1.5 4 4 4',
  plus: 'M10 4v12 M4 10h12',
  heading: 'M5 4v12 M15 4v12 M5 10h10',
  text: 'M3 5h14 M3 10h11 M3 15h8',
  button: 'M4 6h12a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M7 10h6',
  container: 'M4 3H3v3 M16 3h1v3 M3 14v3h3 M17 14v3h-3 M8 3h4 M3 8v4 M17 8v4 M8 17h4',
  card: 'M3 4h14v12H3z M6 8h8 M6 12h5',
  contactForm: 'M3 5h14v10H3z M3 5l7 6 7-6',
  storefront: 'M3 8 5 3h10l2 5v2H3z M4 10v7h12v-7 M8 17v-4h4v4',
  sectionLink: 'M8 5H4v11h12v-4 M10 4h6v6 M16 4l-8 8',
  badge: 'M3 6h8l6 4-6 4H3z M6 10h1',
  alert: 'M10 3 18 17H2z M10 8v4 M10 14v.25',
  accordion: 'M3 4h14v12H3z M3 8h14 m5 4 2 2 2-2',
  image: 'M3 4h14v12H3z M3 13l5-5 4 4 2-2 3 3 M13 7h.1',
  avatar: 'M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M4 17v-1a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v1',
  quote: 'M7 5c-3 1-4 3-4 6v3h5v-5H5 M16 5c-3 1-4 3-4 6v3h5v-5h-3',

  metric: 'M3 4h14v12H3z M6 8h5 M6 12h3 m3 1 3-3 m-2 0h2v2',
  metricValue: 'M4 7h6 M7 4v6 M12 13h4 M12 16h4',
  dashboardNavLink: 'M3 5h14v10H3z M6 10h8 m-3-3 3 3-3 3',
  dashboardDateFilter: navigationIconPaths.calendar,
  dashboardSummary: 'M3 4h14v12H3z M6 8h4 M6 12h4 M13 12V8m2 4V6',
  dashboardHeader: 'M3 5h14v10H3z M3 9h14 M6 7h2',
  dashboardBreadcrumbs: 'M3 10h3 m2-3 3 3-3 3 M13 10h4',
  tableSearch: 'M3 4h14v4H3z M3 11h5 M3 15h4 M16 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M15 14l3 3',
  dashboardPeriod: navigationIconPaths.calendar,
  statistic: 'M3 16h14 M5 13v-3 M10 13V7 M15 13V4',
  list: 'M7 5h10 M7 10h10 M7 15h10 M3 5h.1 M3 10h.1 M3 15h.1',
  divider: 'M3 10h14 M6 6h8 M6 14h8',

  cursor: 'm5 3 10 8-5 .7-2.3 4.4L5 3z',
  duplicate: 'M7 7h10v10H7z M13 5V3H3v10h2',
  edit: 'm4 13 9-9 3 3-9 9-4 1z M11 6l3 3',
  trash: 'M4 6h12 M8 6V3h4v3 M6 6l1 11h6l1-11 M9 9v5 M11 9v5',

  alignStretch: 'M3 4v12 M17 4v12 M6 8h8v4H6z',
  alignStart: 'M3 4v12 M6 8h7v4H6z',
  alignCenter: 'M10 4v4 M10 12v4 M6 8h8v4H6z',
  alignEnd: 'M17 4v12 M7 8h7v4H7z',
} as const

defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg class="workspace-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path
      :d="paths[name]"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>
