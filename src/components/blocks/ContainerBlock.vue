<script setup lang="ts">
import { computed } from 'vue'
import type { DashboardContainerStyle } from '@ui-builder/dashboard/container'
import { provideDashboard } from '@ui-builder/dashboard-ui/dashboard-scope'
import {
  dashboardColors,
  dashboardGlassControls,
  dashboardGlassKeys,
  dashboardThemes,
  isGlassDashboardTheme,
} from '@ui-builder/dashboard/dashboardTheme'
import { mobileStackMaxWidth, type ContainerStyle } from '@ui-builder/project-preset/containerStyle'
import type { StorefrontContainerStyle } from '@ui-builder/commerce/container'
import { ProductDetailsLayout } from '@ui-builder/commerce-ui/blocks'
import SidebarDrawerLayout from './SidebarDrawerLayout.vue'
import MobileNavigationDrawer from './MobileNavigationDrawer.vue'

// Vue's prop compiler needs the feature interfaces to declare their runtime props.
const props = defineProps<
  {
    text: string
    builderPreview?: boolean
    builderViewportWidth?: number
    builderDisclosureOpen?: boolean
    sidebarId?: string
    sidebarLabel?: string
    sidebarSelectedLayer?: string
  } & Partial<ContainerStyle> &
    DashboardContainerStyle &
    StorefrontContainerStyle
>()

provideDashboard(props)
const anchorAttrs = computed(() => ({
  'data-section-anchor': props.sectionAnchor || undefined,
  tabindex: props.sectionAnchor ? -1 : undefined,
}))

const showMobileDrawer = computed(
  () =>
    props.builderPreview &&
    props.mobileNavigation === 'drawer' &&
    (props.builderViewportWidth ?? 1280) <= mobileStackMaxWidth,
)

const panelClasses = computed(() => ({
  'analytics-panel builder-container-panel': Boolean(
    props.containerSurface && props.containerSurface !== 'plain',
  ),
  'builder-container-accent': props.containerSurface === 'accent',
  'builder-container-highlight': props.containerSurface === 'highlight',
}))

const theme = computed(() => dashboardThemes[props.dashboardTheme ?? 'dark'])

const surface = computed(() => {
  if (props.layout !== 'dashboard') {
    return { backgroundColor: props.background ?? undefined }
  }

  const colors = Object.fromEntries(
    dashboardColors.map(([key, , token]) => [
      `--dashboard-${token}`,
      props[key] ?? theme.value[token],
    ]),
  )

  const glass = Object.fromEntries(
    dashboardGlassKeys.map((key) => {
      const { cssProperty, defaultValue, unit } = dashboardGlassControls[key]

      return [cssProperty, `${props[key] ?? defaultValue}${unit}`]
    }),
  )

  return { ...colors, ...glass }
})

function closeNavigationDisclosure(event: KeyboardEvent) {
  const disclosure = event.currentTarget as HTMLDetailsElement

  if (!disclosure.open || !disclosure.closest('nav')) {
    return
  }

  event.stopPropagation()
  event.preventDefault()
  disclosure.open = false
  disclosure.querySelector('summary')?.focus()
}
</script>

<template>
  <ProductDetailsLayout
    v-if="layout === 'productDetails'"
    :text="text"
    :preview="builderPreview"
    :style="surface"
    v-bind="anchorAttrs"
  >
    <slot />
  </ProductDetailsLayout>
  <details
    v-else-if="layout === 'disclosure'"
    :open="builderDisclosureOpen ?? (!builderPreview || initiallyOpen)"
    class="min-w-0 rounded-lg border border-edge"
    :style="surface"
    v-bind="anchorAttrs"
    @keydown.esc="closeNavigationDisclosure"
  >
    <summary
      class="cursor-pointer rounded-lg p-3 text-sm font-semibold text-ink focus-visible:outline-2"
    >
      {{ text }}
    </summary>
    <slot />
  </details>
  <SidebarDrawerLayout
    v-else-if="layout === 'sidebar'"
    :label="sidebarLabel || text || 'Navigation'"
    :preview="builderPreview ?? false"
    :viewport-width="builderViewportWidth ?? 1280"
    :sidebar-id="sidebarId"
    :selected-layer-id="sidebarSelectedLayer"
    :style="surface"
    :class="panelClasses"
    v-bind="anchorAttrs"
  >
    <slot />
  </SidebarDrawerLayout>
  <component
    :is="layout === 'product' ? 'article' : (landmark ?? 'div')"
    v-else
    class="rounded-lg"
    :class="{
      ...panelClasses,
      'store-header': layout === 'storeHeader',
      'product-card': layout === 'product',
      'product-gallery': layout === 'product' && productPresentation === 'gallery',
      'product-card-bordered': layout === 'product' && productPresentation !== 'gallery',
      'dashboard-shell': layout === 'dashboard',
      'dashboard-chart-panel': layout === 'chartPanel',
      'carousel-layout': layout === 'carousel',
      'pb-6 min-[768px]:pb-10': layout === 'catalog' && catalogEditorial,
      'storefront-footer-dark': landmark === 'footer' && darkFooter,
    }"
    v-bind="anchorAttrs"
    :style="surface"
    :data-mobile-navigation="showMobileDrawer ? '' : undefined"
    :aria-label="
      layout === 'storeHeaderRow' && landmark === 'nav' ? 'Catalog navigation' : undefined
    "
    :data-dashboard-theme="layout === 'dashboard' ? (dashboardTheme ?? 'dark') : undefined"
    :data-dashboard-navigation="layout === 'dashboard' ? dashboardNavigation : undefined"
    :data-dashboard-report-view="dashboardReportView"
    :tabindex="dashboardReportView ? -1 : anchorAttrs.tabindex"
    :data-dashboard-glass="
      layout === 'dashboard' && isGlassDashboardTheme(dashboardTheme) ? '' : undefined
    "
  >
    <p v-if="text && layout !== 'carousel' && layout !== 'catalog'" class="mt-0 mb-2 font-semibold">
      {{ text }}
    </p>
    <MobileNavigationDrawer v-if="showMobileDrawer"><slot /></MobileNavigationDrawer>
    <slot v-else />
  </component>
</template>
