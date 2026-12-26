<script setup lang="ts">
import { computed } from 'vue'
import type { BlockTemplateNode } from '@ui-builder/project-preset/library'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ node: BlockTemplateNode }>()

function flatten(node: BlockTemplateNode): BlockTemplateNode[] {
  return node.type === 'container' ? [node, ...node.children.flatMap(flatten)] : [node]
}

function thumbnailKind(
  types: ReadonlySet<BlockTemplateNode['type']>,
  layout: { carousel: boolean; split: boolean; footer: boolean },
  hasImages: boolean,
  hasTestimonials: boolean,
) {
  if (types.has('dashboardNavLink')) {
    return 'dashboard'
  }
  if (types.has('cartItems') || types.has('checkoutForm')) {
    return 'checkout'
  }
  if (types.has('chart')) {
    return 'chart'
  }
  if (hasTestimonials) {
    return 'testimonials'
  }
  if (layout.split && hasImages) {
    return 'split'
  }
  if (types.has('productPrice') || (layout.carousel && hasImages)) {
    return 'products'
  }
  if (hasImages) {
    return 'spotlight'
  }
  if (types.has('accordion')) {
    return 'accordion'
  }
  if (layout.footer) {
    return 'footer'
  }

  return 'default'
}

const thumbnail = computed(() => {
  const nodes = flatten(props.node)
  const nodeTypes = new Set(nodes.map(({ type }) => type))
  const root = props.node.type === 'container' ? props.node.props : undefined

  const carousel = nodes.some(
    (node) => node.type === 'container' && node.props.layout === 'carousel',
  )

  const testimonialCount = nodes.filter(({ type }) => type === 'avatar').length
  const imageCount = nodes.filter(({ type }) => type === 'image').length

  return {
    kind: thumbnailKind(
      nodeTypes,
      { carousel, split: root?.layout === 'split', footer: root?.landmark === 'footer' },
      imageCount > 0,
      testimonialCount > 0,
    ),
    carousel,
    testimonials: Math.min(testimonialCount, carousel ? 2 : 3),
    promos: Math.min(imageCount, 2),
    products: Math.min(imageCount, nodeTypes.has('productPrice') ? 3 : 2),
    commerceIcon: nodeTypes.has('cartItems') ? 'cartItems' : 'checkoutForm',
    calloutIcon: nodeTypes.has('list') ? 'list' : 'alert',
    hasCards: nodeTypes.has('card') || nodeTypes.has('statistic') || nodeTypes.has('metricValue'),
  } as const
})
</script>

<template>
  <span v-if="thumbnail.kind === 'dashboard'" class="block-thumb flex! flex-row gap-2">
    <span class="thumb-panel thumb-copy w-1/4 shrink-0 bg-accent/10">
      <span class="thumb-heading"></span>
      <span v-for="index in 3" :key="index" class="thumb-line"></span>
    </span>
    <span class="thumb-copy min-w-0 flex-1">
      <span class="thumb-heading"></span>
      <span class="thumb-row">
        <span v-for="index in 3" :key="index" class="thumb-panel"
          ><span class="thumb-line"></span
        ></span>
      </span>
      <span class="thumb-panel thumb-copy">
        <span v-for="index in 2" :key="index" class="thumb-line"></span>
      </span>
    </span>
  </span>
  <span v-else-if="thumbnail.kind === 'checkout'" class="block-thumb">
    <span class="thumb-heading"></span>
    <span class="thumb-row min-h-0 flex-1">
      <span class="thumb-panel thumb-copy flex-[1.5]">
        <WorkspaceIcon :name="thumbnail.commerceIcon" class="text-accent" />
        <span v-for="index in 3" :key="index" class="thumb-line"></span>
      </span>
      <span class="thumb-panel thumb-copy">
        <span class="thumb-heading"></span>
        <span class="thumb-line thumb-short"></span>
        <span class="thumb-cta"></span>
      </span>
    </span>
  </span>
  <span v-else-if="thumbnail.kind === 'chart'" class="block-thumb">
    <span class="thumb-heading"></span>
    <span class="thumb-row">
      <span v-for="index in 3" :key="index" class="thumb-panel thumb-copy">
        <span class="thumb-heading"></span>
        <span class="thumb-line thumb-short"></span>
      </span>
    </span>
    <span class="thumb-row min-h-0 flex-1">
      <span class="thumb-panel flex min-h-0 items-end gap-1">
        <span
          v-for="(height, index) in [36, 63, 50, 78, 92]"
          :key="index"
          class="flex-1 rounded-t-sm bg-accent/60"
          :style="{ height: height + '%' }"
        ></span>
      </span>
      <span class="thumb-panel thumb-copy">
        <span v-for="index in 3" :key="index" class="thumb-line"></span>
      </span>
    </span>
  </span>
  <span v-else-if="thumbnail.kind === 'testimonials'" class="block-thumb">
    <span class="thumb-heading thumb-center"></span>
    <span class="thumb-row">
      <span v-for="index in thumbnail.testimonials" :key="index" class="thumb-panel thumb-quote">
        <span class="thumb-mark">“</span>
        <span class="thumb-line"></span>
        <span class="thumb-author">
          <span class="thumb-avatar"></span>
          <span class="thumb-line"></span>
        </span>
      </span>
    </span>
    <span v-if="thumbnail.carousel" class="thumb-dots"></span>
  </span>

  <span v-else-if="thumbnail.kind === 'split'" class="block-thumb thumb-split">
    <span class="thumb-panel thumb-feature">
      <span class="thumb-copy">
        <span class="thumb-heading"></span>
        <span class="thumb-line"></span>
        <span class="thumb-cta"></span>
      </span>
      <span class="thumb-image"></span>
    </span>
    <span class="thumb-side">
      <span v-for="index in thumbnail.promos" :key="index" class="thumb-panel thumb-promo">
        <span class="thumb-heading"></span>
        <span class="thumb-image"></span>
      </span>
    </span>
  </span>

  <span v-else-if="thumbnail.kind === 'products'" class="block-thumb">
    <span class="thumb-heading thumb-center"></span>
    <span class="thumb-row">
      <span v-for="index in thumbnail.products" :key="index" class="thumb-panel thumb-product">
        <span class="thumb-image"></span>
        <span class="thumb-line"></span>
      </span>
    </span>
    <span v-if="thumbnail.carousel" class="thumb-dots"></span>
  </span>

  <span v-else-if="thumbnail.kind === 'spotlight'" class="block-thumb thumb-spotlight">
    <span class="thumb-image"></span>
    <span class="thumb-copy">
      <span class="thumb-heading"></span>
      <span class="thumb-line"></span>
      <span class="thumb-line thumb-short"></span>
      <span class="thumb-mark">“</span>
    </span>
  </span>

  <span v-else-if="thumbnail.kind === 'accordion'" class="block-thumb">
    <span class="thumb-heading"></span>
    <span v-for="index in 3" :key="index" class="thumb-disclosure">
      <span class="thumb-line"></span>
      <WorkspaceIcon name="plus" />
    </span>
  </span>

  <span v-else-if="thumbnail.kind === 'footer'" class="block-thumb thumb-footer">
    <span class="thumb-row">
      <span v-for="index in 3" :key="index" class="thumb-copy">
        <span class="thumb-heading"></span>
        <span class="thumb-line"></span>
        <span class="thumb-line thumb-short"></span>
      </span>
    </span>
    <span class="thumb-rule"></span>
  </span>

  <span v-else class="block-thumb">
    <span class="thumb-heading"></span>
    <span class="thumb-line thumb-short"></span>
    <span v-if="thumbnail.hasCards" class="thumb-row">
      <span v-for="index in 2" :key="index" class="thumb-panel thumb-copy">
        <span class="thumb-heading"></span>
        <span class="thumb-line"></span>
      </span>
    </span>
    <span v-else class="thumb-panel thumb-callout">
      <WorkspaceIcon :name="thumbnail.calloutIcon" />
      <span class="thumb-copy">
        <span class="thumb-heading"></span>
        <span class="thumb-line"></span>
      </span>
    </span>
  </span>
</template>
