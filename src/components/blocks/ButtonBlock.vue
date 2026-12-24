<script setup lang="ts">
import { computed, inject } from 'vue'
import { safeActionUrl, type ButtonAction } from '@ui-builder/core/pageActions'
import {
  pageRuntimeKey,
  isPlainLinkClick,
  scrollToSection,
} from '@ui-builder/vue-runtime/page-runtime'
import { defaultBagBadgeColor } from '@ui-builder/commerce/components'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import { dashboardNavigationIcon } from '@ui-builder/dashboard/navigationIcons'
import { fillContrast } from '@ui-builder/core/layerStyle'
import { storefrontCheckoutKey, storefrontKey } from '@ui-builder/commerce-ui/storefront'
import { StoreIcon } from '@ui-builder/commerce-ui/icons'

const props = withDefaults(
  defineProps<{
    text: string
    size?: BlockProps['size']
    buttonStyle?: BlockProps['buttonStyle']
    fullWidth?: boolean
    action?: ButtonAction
    buttonIcon?: string
    dashboardNavigation?: boolean
    imageSource?: string
    bagCounter?: BlockProps['bagCounter']
    bagBadgePosition?: BlockProps['bagBadgePosition']
    bagBadgeColor?: string
  }>(),
  {
    size: 'medium',
    buttonStyle: 'primary',
    bagCounter: 'inline',
    bagBadgePosition: 'top-right',
    bagBadgeColor: defaultBagBadgeColor,
  },
)

const sizes = {
  small: 'px-2.5 py-1.5 text-sm',
  medium: 'px-[0.9rem] py-2 text-base',
  large: 'px-5 py-3 text-lg',
}

const variants = {
  primary: 'bg-accent text-white',
  secondary: 'bg-control-hover text-ink',
  outline: 'bg-transparent text-accent ring-1 ring-accent ring-inset',
  text: 'commerce-text-link',
  tile: 'commerce-tile',
}

const badgePositions = {
  'top-right': 'right-0 top-0 -translate-y-1/2',
  'top-left': 'left-0 top-0 -translate-y-1/2',
  'bottom-right': 'right-0 bottom-0 translate-y-1/2',
  'bottom-left': 'left-0 bottom-0 translate-y-1/2',
}

const badgeStyle = computed(() => ({
  backgroundColor: props.bagBadgeColor,
  color: fillContrast({ fill: props.bagBadgeColor })?.color,
}))

const runtime = inject(pageRuntimeKey)
const storefront = inject(storefrontKey)
const checkout = inject(storefrontCheckoutKey)

const opensBag = computed(() => props.action?.kind === 'openBag')
const dashboardPageLink = computed(() => props.dashboardNavigation && props.action?.kind === 'page')

const icon = computed(() =>
  dashboardPageLink.value
    ? dashboardNavigationIcon(props.text, props.buttonIcon)
    : props.buttonIcon,
)

const tile = computed(() => props.buttonStyle === 'tile')

const commerceDestination = computed(() => {
  const action = props.action

  if (action?.kind === 'openBag' || action?.kind === 'checkout') {
    return action.target && runtime?.href(action.target) ? action.target : undefined
  }

  return undefined
})

const count = computed(() => storefront?.count.value ?? 0)
const counterVisible = computed(() => opensBag.value && props.bagCounter !== 'hidden')

const bagLabel = computed(() => {
  if (!opensBag.value) {
    return
  }

  const label = props.text.trim() || 'Shopping bag'

  if (!counterVisible.value) {
    return label
  }

  const itemLabel = count.value === 1 ? 'item' : 'items'

  return `${label}, ${count.value} ${itemLabel}`
})

const currentPage = computed(
  () =>
    props.action?.kind === 'page' &&
    props.action.collection === undefined &&
    props.action.filter === undefined &&
    runtime?.isCurrent(props.action.target),
)

const currentGroup = computed(
  () =>
    props.dashboardNavigation &&
    props.action?.kind === 'page' &&
    props.action.activeOn?.some((pageId) => runtime?.isCurrent(pageId)),
)

const currentLocation = computed(
  () => (currentPage.value && 'page') || (currentGroup.value && 'location') || undefined,
)

const link = computed(() => {
  const action = props.action

  if (!runtime?.preview.value) {
    return
  }
  if (action?.kind === 'page') {
    return runtime.href(action.target, action)
  }
  if (action?.kind === 'url') {
    return safeActionUrl(action.target)
  }

  return undefined
})

const enabled = computed(
  () =>
    runtime?.preview.value &&
    (Boolean(link.value) ||
      props.action?.kind === 'back' ||
      (opensBag.value && Boolean(checkout && storefront?.enabled.value)) ||
      (props.action?.kind === 'checkout' && Boolean(checkout && storefront?.canCheckout.value)) ||
      (props.action?.kind === 'section' && Boolean(props.action.target))),
)

function activate(event: MouseEvent) {
  const action = props.action

  if (!enabled.value || !runtime || !action) {
    return
  }
  if (action.kind === 'page' && isPlainLinkClick(event)) {
    event.preventDefault()
    const link = event.currentTarget as HTMLElement
    link.closest('nav details[open]')?.removeAttribute('open')
    runtime.navigate(action.target, action)
  } else if (action.kind === 'section') {
    scrollToSection(event.currentTarget as HTMLElement, action.target, (target) => {
      const form = target.querySelector<HTMLDetailsElement>('details[data-record-form-preview]')

      if (form) {
        form.open = true
      }
    })
  } else if (action.kind === 'back') {
    runtime.back()
  } else if (action.kind === 'openBag' || action.kind === 'checkout') {
    if (action.kind === 'checkout') {
      storefront?.clearDirectCheckout()
    }
    if (commerceDestination.value) {
      runtime.navigate(commerceDestination.value)
    } else {
      checkout?.(undefined, action.kind === 'checkout' ? 'delivery' : 'bag')
    }
  }
}
</script>

<template>
  <component
    :is="link ? 'a' : 'button'"
    class="storefront-button rounded-[0.35rem] border-0 text-center font-semibold no-underline focus-visible:outline-2"
    :class="[
      sizes[size],
      variants[buttonStyle],
      icon || counterVisible ? 'inline-flex items-center justify-center gap-1.5' : 'inline-block',
      { 'w-full': fullWidth, 'cursor-pointer': enabled, relative: opensBag },
    ]"
    :type="link ? undefined : 'button'"
    :disabled="link ? undefined : !enabled"
    :href="link"
    :data-button-variant="buttonStyle"
    :data-page-link="action?.kind === 'page' ? buttonStyle : undefined"
    :title="dashboardPageLink ? text : undefined"
    :data-current-page="currentPage || currentGroup ? '' : undefined"
    :data-storefront-bag="opensBag ? '' : undefined"
    :aria-haspopup="
      (opensBag || action?.kind === 'checkout') && !commerceDestination ? 'dialog' : undefined
    "
    :aria-label="bagLabel"
    :aria-current="link ? currentLocation : undefined"
    :target="action?.kind === 'url' && link ? '_blank' : undefined"
    :rel="action?.kind === 'url' && link ? 'noopener noreferrer' : undefined"
    @click="activate"
  >
    <img
      v-if="tile && imageSource && !dashboardPageLink"
      :src="imageSource"
      loading="lazy"
      alt=""
    />
    <StoreIcon v-else-if="icon" :name="icon" class="size-[1em] shrink-0" />
    <span
      v-if="tile || icon || opensBag"
      v-show="text"
      class="min-w-0"
      :class="{ 'storefront-bag-label': opensBag }"
      >{{ text }}</span
    >
    <template v-else>{{ text }}</template>
    <span
      v-if="counterVisible"
      aria-hidden="true"
      class="tabular-nums"
      :data-bag-counter="bagCounter"
      :class="
        bagCounter === 'badge'
          ? [
              badgePositions[bagBadgePosition],
              'absolute min-w-[1.15rem] rounded-full px-1 text-xs leading-[1.15rem] ring-2 ring-white',
            ]
          : 'shrink-0'
      "
      :style="bagCounter === 'badge' ? badgeStyle : undefined"
      >{{ count }}</span
    >
  </component>
</template>
