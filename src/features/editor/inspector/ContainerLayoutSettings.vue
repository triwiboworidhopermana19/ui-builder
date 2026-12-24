<script setup lang="ts">
import {
  carouselColumnOptions,
  catalogColumnOptions,
  containerSurfaces,
  inlineOverflowOptions,
  type ContainerProps,
  type ContainerStyle,
} from '@ui-builder/project-preset/containerStyle'

defineProps<{ settings: ContainerProps }>()
const emit = defineEmits<{ change: [settings: Partial<ContainerStyle>] }>()

const fieldClass =
  'w-full min-w-0 rounded-[0.4rem] border border-field-edge bg-white px-2 py-1.5 font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function changeSurface(event: Event) {
  const surface = containerSurfaces.find(
    ({ value }) => value === (event.currentTarget as HTMLSelectElement).value,
  )

  if (surface) {
    emit('change', { containerSurface: surface.value })
  }
}

function changeInlineOverflow(event: Event) {
  const { value } = event.currentTarget as HTMLSelectElement
  const overflow = inlineOverflowOptions.find((option) => option.value === value)

  if (overflow) {
    emit('change', { inlineOverflow: overflow.value })
  }
}

function changeCarouselColumns(event: Event) {
  const value = Number((event.currentTarget as HTMLSelectElement).value)
  const columns = carouselColumnOptions.find((option) => option === value)

  if (columns) {
    emit('change', { carouselColumns: columns })
  }
}
</script>

<template>
  <label v-if="settings.layout === 'inline'" class="grid gap-1 font-semibold">
    Inline overflow
    <select
      :class="fieldClass"
      :value="settings.inlineOverflow ?? 'wrap'"
      @change="changeInlineOverflow"
    >
      <option v-for="option in inlineOverflowOptions" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </label>
  <label
    v-if="settings.layout === 'inline' && settings.landmark === 'nav'"
    class="grid gap-1 font-semibold"
  >
    Mobile navigation
    <select
      :class="fieldClass"
      :value="settings.mobileNavigation ?? 'inline'"
      @change="
        emit('change', {
          mobileNavigation:
            ($event.currentTarget as HTMLSelectElement).value === 'drawer' ? 'drawer' : 'inline',
        })
      "
    >
      <option value="inline">Inline links</option>
      <option value="drawer">Drawer</option>
    </select>
  </label>

  <label v-if="settings.layout !== 'dashboard'" class="grid gap-1 font-semibold">
    Surface
    <select :class="fieldClass" :value="settings.containerSurface" @change="changeSurface">
      <option v-for="surface in containerSurfaces" :key="surface.value" :value="surface.value">
        {{ surface.label }}
      </option>
    </select>
  </label>
  <template v-if="settings.layout === 'carousel'">
    <label class="grid gap-1 font-semibold">
      Slides per view on Desktop
      <select :class="fieldClass" :value="settings.carouselColumns" @change="changeCarouselColumns">
        <option v-for="option in carouselColumnOptions" :key="option" :value="option">
          {{ option }}
        </option>
      </select>
    </label>
    <label class="flex items-center gap-2 font-semibold">
      <input
        type="checkbox"
        class="accent-accent"
        :checked="settings.carouselAutoplay"
        @change="
          emit('change', { carouselAutoplay: ($event.currentTarget as HTMLInputElement).checked })
        "
      />
      Autoplay
    </label>
  </template>

  <label v-if="settings.layout === 'disclosure'" class="flex items-center gap-2 font-semibold">
    <input
      type="checkbox"
      class="accent-accent"
      :checked="settings.initiallyOpen"
      @change="
        emit('change', { initiallyOpen: ($event.currentTarget as HTMLInputElement).checked })
      "
    />
    Open by default
  </label>
  <label v-if="settings.layout === 'product'" class="grid gap-1 font-semibold">
    Product presentation
    <select
      :class="fieldClass"
      :value="settings.productPresentation ?? 'card'"
      @change="
        emit('change', {
          productPresentation:
            ($event.currentTarget as HTMLSelectElement).value === 'gallery' ? 'gallery' : 'card',
        })
      "
    >
      <option value="card">Bordered card</option>
      <option value="gallery">Gallery tile</option>
    </select>
  </label>

  <label v-if="settings.layout === 'catalog'" class="flex items-center gap-2 font-semibold">
    <input
      type="checkbox"
      class="accent-accent"
      :checked="settings.catalogDense"
      @change="emit('change', { catalogDense: ($event.currentTarget as HTMLInputElement).checked })"
    />
    Compact product grid
  </label>
  <label v-if="settings.layout === 'catalog'" class="grid gap-1.5 font-semibold">
    Desktop columns
    <select
      :class="fieldClass"
      :value="settings.catalogColumns ?? ''"
      @change="
        emit('change', {
          catalogColumns: catalogColumnOptions.find(
            (count) => count === Number(($event.currentTarget as HTMLSelectElement).value),
          ),
        })
      "
    >
      <option value="">Automatic</option>
      <option v-for="count in catalogColumnOptions" :key="count" :value="count">{{ count }}</option>
    </select>
  </label>
  <label v-if="settings.landmark === 'footer'" class="flex items-center gap-2 font-semibold">
    <input
      type="checkbox"
      class="accent-accent"
      :checked="settings.darkFooter"
      @change="emit('change', { darkFooter: ($event.currentTarget as HTMLInputElement).checked })"
    />
    Dark footer
  </label>
  <label v-if="settings.layout === 'catalog'" class="flex items-center gap-2 font-semibold">
    <input
      type="checkbox"
      class="accent-accent"
      :checked="settings.catalogEditorial"
      @change="
        emit('change', { catalogEditorial: ($event.currentTarget as HTMLInputElement).checked })
      "
    />
    Editorial product grid
  </label>
  <label v-if="settings.layout === 'row'" class="flex items-center gap-2 font-semibold">
    <input
      type="checkbox"
      class="accent-accent"
      :checked="settings.stackOnMobile"
      data-guide-control="stack-on-mobile"
      @change="
        emit('change', { stackOnMobile: ($event.currentTarget as HTMLInputElement).checked })
      "
    />
    Stack on Mobile
  </label>
  <label
    v-if="settings.layout === 'row' || settings.layout === 'split'"
    class="flex items-center gap-2 font-semibold"
  >
    <input
      type="checkbox"
      class="accent-accent"
      :checked="settings.matchRowHeights"
      @change="
        emit('change', { matchRowHeights: ($event.currentTarget as HTMLInputElement).checked })
      "
    />
    {{ settings.layout === 'split' ? 'Match column heights' : 'Match item heights' }}
  </label>
</template>
