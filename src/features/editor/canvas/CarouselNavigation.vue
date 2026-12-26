<script setup lang="ts">
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{
  label: string
  pages: number
  trackId: string
  autoplay: boolean
  editing: boolean
  visibleSlides: number
  slideCount: number
  shared: boolean
  bounded: boolean
}>()

const emit = defineEmits<{ interact: [] }>()
const page = defineModel<number>({ required: true })
const paused = defineModel<boolean>('paused', { required: true })

const arrowClass =
  'grid size-7 shrink-0 cursor-pointer place-items-center rounded-full border border-edge bg-white text-ink hover:bg-[#e7eee9] focus-visible:outline-2 focus-visible:outline-accent min-[641px]:size-8 min-[1024px]:size-9'

function move(direction: -1 | 1) {
  const next = page.value + direction

  if (props.bounded && (next < 0 || next >= props.pages)) {
    return
  }

  goToPage((next + props.pages) % props.pages)
}

function goToPage(next: number) {
  emit('interact')
  page.value = next
}

function handleKey(event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
    return
  }

  event.preventDefault()
  move(event.key === 'ArrowLeft' ? -1 : 1)
}
</script>

<template>
  <div
    class="carousel-navigation"
    :class="
      shared
        ? 'col-start-1 row-start-2 flex min-w-0 items-center justify-center gap-2 pt-3'
        : 'contents'
    "
    :role="shared ? 'group' : undefined"
    :aria-label="shared ? `${label} controls` : undefined"
    @keydown="handleKey"
    @click.stop
  >
    <div
      class="carousel-arrows"
      :class="
        shared
          ? 'contents'
          : 'pointer-events-none z-3 col-start-1 row-start-1 flex items-end justify-end gap-1.5 p-2.5'
      "
      :role="shared ? undefined : 'group'"
      :aria-label="shared ? undefined : `${label} controls`"
    >
      <button
        v-if="autoplay"
        type="button"
        :class="arrowClass"
        class="sr-only focus-visible:not-sr-only focus-visible:pointer-events-auto focus-visible:min-h-9 focus-visible:min-w-9"
        :aria-label="paused ? 'Resume autoplay' : 'Pause autoplay'"
        :title="paused ? 'Resume autoplay' : 'Pause autoplay'"
        :aria-controls="trackId"
        @click="paused = !paused"
      >
        <WorkspaceIcon :name="paused ? 'play' : 'pause'" class="size-4" />
      </button>
      <button
        type="button"
        :class="[arrowClass, { 'shadow-sm': !shared, 'opacity-45': bounded && page === 0 }]"
        class="pointer-events-auto order-1"
        aria-label="Previous slide"
        :aria-disabled="bounded && page === 0 ? 'true' : undefined"
        :aria-controls="trackId"
        @focus="emit('interact')"
        @click="move(-1)"
      >
        <WorkspaceIcon name="chevron" class="size-3 rotate-180 min-[1024px]:size-4" />
      </button>
      <button
        type="button"
        :class="[arrowClass, { 'shadow-sm': !shared, 'opacity-45': bounded && page === pages - 1 }]"
        class="pointer-events-auto order-3"
        aria-label="Next slide"
        :aria-disabled="bounded && page === pages - 1 ? 'true' : undefined"
        :aria-controls="trackId"
        @focus="emit('interact')"
        @click="move(1)"
      >
        <WorkspaceIcon name="chevron" class="size-3 min-[1024px]:size-4" />
      </button>
    </div>
    <div
      class="carousel-pagination"
      :class="
        shared
          ? 'order-2 min-w-0'
          : 'col-start-1 row-start-2 flex min-w-0 flex-wrap items-center justify-center pt-1'
      "
      :role="shared ? undefined : 'group'"
      :aria-label="shared ? undefined : `${label} pages`"
    >
      <span v-if="editing" class="text-xs font-medium text-muted" role="status">
        <template v-if="visibleSlides > 1">
          Slides {{ page + 1 }}–{{ page + visibleSlides }} of {{ slideCount }}
        </template>
        <template v-else>Slide {{ page + 1 }} of {{ slideCount }}</template>
      </span>
      <div v-else class="flex flex-wrap items-center justify-center">
        <button
          v-for="number in pages"
          :key="number"
          type="button"
          class="group grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent focus-visible:outline-2 focus-visible:outline-accent"
          :aria-label="`Go to page ${number} of ${pages}`"
          :aria-current="page === number - 1 ? 'true' : undefined"
          :aria-controls="trackId"
          @focus="emit('interact')"
          @click="goToPage(number - 1)"
        >
          <span
            class="block size-2.5 rounded-full bg-[#c4d2ca] group-aria-[current=true]:bg-[#244537]"
            aria-hidden="true"
          ></span>
        </button>
      </div>
      <span
        v-if="!editing"
        class="sr-only"
        role="status"
        :aria-live="autoplay && !paused ? 'off' : 'polite'"
      >
        Page {{ page + 1 }} of {{ pages }}
      </span>
    </div>
  </div>
</template>
