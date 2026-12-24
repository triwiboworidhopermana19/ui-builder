<script setup lang="ts">
import { computed, useId } from 'vue'
import {
  gradientCss,
  spacingEdges,
  type LayerAppearance,
  type LayerSpacing,
  type LayerStyleScope,
} from '@ui-builder/core/layerStyle'

const props = defineProps<{
  scope: Exclude<LayerStyleScope, 'base'>
  overrides: LayerAppearance
  base?: LayerAppearance
}>()

const emit = defineEmits<{ reset: [property: keyof LayerAppearance] }>()
const headingId = useId()

function pixels(value: number) {
  return `${value} px`
}

function spacing(value: LayerSpacing) {
  const sides = spacingEdges.map((edge) => value[edge])

  return sides.every((side) => side === value.top) ? pixels(value.top) : `${sides.join(' / ')} px`
}

const rows = computed(() => {
  const result: {
    property: keyof LayerAppearance
    label: string
    value: string
    base: string
  }[] = []

  function add<Key extends keyof LayerAppearance>(
    property: Key,
    label: string,
    format: (value: NonNullable<LayerAppearance[Key]>) => string = String,
    fallback = 'Default',
  ) {
    const value = props.overrides[property]

    if (value === undefined) {
      return
    }

    const base = props.base?.[property]
    result.push({
      property,
      label,
      value: value === null ? fallback : format(value),
      base: base == null ? fallback : format(base),
    })
  }

  add('width', 'Width', ({ value, unit }) => (unit === 'px' ? pixels(value) : `${value}%`), 'Auto')
  add('height', 'Min height', pixels, 'Auto')
  add('margin', 'Margin', spacing)
  add('padding', 'Padding', spacing)
  add('rowGap', 'Vertical gap', pixels)
  add('alignment', 'Horizontal alignment', String, 'stretch')
  add('textWrap', 'Text wrapping', (value) =>
    value === 'wrap' ? 'Wrap' : 'Single line with ellipsis',
  )
  add('fontSize', 'Font size', pixels)
  add('fontWeight', 'Font weight')
  add('textAlign', 'Text alignment')
  add('textColor', 'Text color')
  add('opacity', 'Opacity', (value) => `${value}%`, '100%')
  add('fill', 'Fill color', String, 'None')
  add('gradient', 'Gradient', gradientCss, 'None')
  add(
    'motion',
    'Motion',
    ({ preset, duration, delay }) => `${preset} · ${duration} ms · ${delay} ms delay`,
    'None',
  )
  add('customCss', 'Custom CSS', (value) => value || 'None', 'None')

  return result
})
</script>

<template>
  <section class="style-section" :aria-labelledby="headingId">
    <h3 :id="headingId" class="style-section-label">
      {{ scope === 'mobile' ? 'Mobile overrides' : 'Tablet & Desktop overrides' }}
    </h3>
    <ul class="m-0 list-none divide-y divide-edge px-4 py-1">
      <li
        v-for="row in rows"
        :key="row.property"
        class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2"
      >
        <div class="min-w-0">
          <p class="m-0 text-xs font-semibold">{{ row.label }}</p>
          <p class="mt-0.5 mb-0 flex min-w-0 flex-wrap gap-x-2 text-xs">
            <span class="max-w-full truncate" :title="row.value">{{ row.value }}</span>
            <span class="max-w-full truncate text-muted" :title="`All sizes ${row.base}`">
              All sizes {{ row.base }}
            </span>
          </p>
        </div>
        <button
          type="button"
          class="toolbar-button"
          :aria-label="`Reset ${row.label.toLowerCase()}`"
          @click="emit('reset', row.property)"
        >
          Reset
        </button>
      </li>
    </ul>
  </section>
</template>
