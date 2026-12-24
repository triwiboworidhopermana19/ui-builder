<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { alignmentClasses } from './alignment-classes'

const props = withDefaults(
  defineProps<{
    text: string
    description?: string
    quoteDetail?: string
    imageSource?: string
    quoteStyle?: BlockProps['quoteStyle']
    align?: BlockProps['align']
  }>(),
  { align: 'left', quoteStyle: 'standard' },
)

const testimonial = computed(() => props.quoteStyle === 'testimonial')

const figureClass = computed(() => {
  if (testimonial.value) {
    return 'flex h-full flex-col rounded-xl border border-[#dce5dc] bg-white px-5 py-5 shadow-[0_2px_8px_#1d342808]'
  }

  return props.quoteStyle === 'bare'
    ? ''
    : 'rounded-r-lg border-l-4 border-accent bg-control px-4 py-3'
})

const quoteClass = computed(() => {
  if (testimonial.value) {
    return 'mb-5 text-base'
  }

  return props.quoteStyle === 'bare' ? 'text-base' : 'text-lg'
})

const imageFailed = ref(false)

watch(
  () => props.imageSource,
  () => {
    imageFailed.value = false
  },
)

const initials = computed(() =>
  props.description
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => [...part][0])
    .join('')
    .toLocaleUpperCase(),
)

const authorAlignment = { left: 'justify-start', center: 'justify-center', right: 'justify-end' }
</script>

<template>
  <figure class="m-0" :class="[alignmentClasses[align], figureClass]">
    <span
      v-if="testimonial || quoteStyle === 'bare'"
      aria-hidden="true"
      class="mb-3 block font-serif text-5xl leading-9 text-[#527961]"
      >“</span
    >
    <blockquote class="m-0 leading-relaxed whitespace-pre-wrap" :class="quoteClass">
      {{ text }}
    </blockquote>
    <figcaption
      v-if="testimonial && (description || quoteDetail || imageSource)"
      class="mt-auto flex min-w-0 items-center gap-3 border-0 border-t border-solid border-[#e5ebe5] pt-4"
      :class="authorAlignment[align]"
    >
      <span
        v-if="imageSource || initials"
        class="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[#e6eee4] text-sm font-semibold text-[#355342]"
        aria-hidden="true"
      >
        <img
          v-if="imageSource && !imageFailed"
          :src="imageSource"
          alt=""
          class="block size-full object-cover"
          referrerpolicy="no-referrer"
          @error="imageFailed = true"
        />
        <template v-else>{{ initials }}</template>
      </span>
      <span class="grid gap-0.5 text-sm leading-tight">
        <strong v-if="description" class="whitespace-pre-wrap">{{ description }}</strong>
        <span v-if="quoteDetail" class="text-xs text-muted">{{ quoteDetail }}</span>
      </span>
    </figcaption>
    <figcaption
      v-else-if="description"
      class="mt-2 text-sm leading-normal whitespace-pre-wrap text-muted"
    >
      {{ description }}
    </figcaption>
  </figure>
</template>
