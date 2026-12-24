<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import {
  gradientCss,
  isGradientColor,
  maxGradientStops,
  type GradientStop,
  type LayerGradient,
} from '@ui-builder/core/layerStyle'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ gradient: LayerGradient }>()
const emit = defineEmits<{ change: [gradient: LayerGradient] }>()
const activeIndex = ref(0)
const track = useTemplateRef('track')
const drag = ref<{ pointerId: number; index: number; startX: number; position?: number }>()

const selectedIndex = computed(() => Math.min(activeIndex.value, props.gradient.stops.length - 1))
const selectedStop = computed(() => props.gradient.stops[selectedIndex.value])

const stopsOnTrack = computed(() =>
  props.gradient.stops.map((stop, index) =>
    drag.value?.index === index && drag.value.position !== undefined
      ? { ...stop, position: drag.value.position }
      : stop,
  ),
)

const trackFill = computed(() => gradientCss({ angle: 90, stops: stopsOnTrack.value }))

function updateStop(index: number, changes: Partial<GradientStop>) {
  const stops = props.gradient.stops.map((stop, i) =>
    i === index ? { ...stop, ...changes } : stop,
  )
  emit('change', { ...props.gradient, stops })
}

function addStop() {
  const stops = props.gradient.stops
  activeIndex.value = stops.length
  emit('change', { ...props.gradient, stops: [...stops, { color: '#818cf8', position: 50 }] })
}

function removeStop() {
  const index = selectedIndex.value
  emit('change', { ...props.gradient, stops: props.gradient.stops.filter((_, i) => i !== index) })
}

function changeNumber(event: Event, previous: number, update: (number: number) => void) {
  const input = event.currentTarget as HTMLInputElement

  if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
    update(input.valueAsNumber)
  } else {
    input.value = String(previous)
  }
}

function changeHex(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const color = input.value.trim()

  if (isGradientColor(color)) {
    updateStop(selectedIndex.value, { color })
  } else {
    input.value = selectedStop.value?.color ?? ''
  }
}

function startDrag(event: PointerEvent, index: number) {
  if (event.button !== 0 || !event.isPrimary) {
    return
  }

  activeIndex.value = index
  drag.value = { pointerId: event.pointerId, index, startX: event.clientX }
  const button = event.currentTarget as HTMLButtonElement
  button.setPointerCapture(event.pointerId)
}

function moveStop(event: PointerEvent) {
  const current = drag.value
  const bounds = track.value?.getBoundingClientRect()

  if (!current || current.pointerId !== event.pointerId || !bounds?.width) {
    return
  }
  if (current.position === undefined && Math.abs(event.clientX - current.startX) < 2) {
    return
  }

  current.position = Math.round(
    Math.min(100, Math.max(0, (100 * (event.clientX - bounds.left)) / bounds.width)),
  )
}

function finishDrag(event: PointerEvent) {
  const current = drag.value

  if (!current || current.pointerId !== event.pointerId) {
    return
  }

  drag.value = undefined
  if (
    event.type === 'pointerup' &&
    current.position !== undefined &&
    current.position !== props.gradient.stops[current.index]?.position
  ) {
    updateStop(current.index, { position: current.position })
  }
}

function moveByKey(event: KeyboardEvent, index: number, position: number) {
  const step = event.shiftKey ? 10 : 1

  if (event.key === 'ArrowLeft') {
    position -= step
  } else if (event.key === 'ArrowRight') {
    position += step
  } else if (event.key === 'Home') {
    position = 0
  } else if (event.key === 'End') {
    position = 100
  } else {
    return
  }

  event.preventDefault()
  activeIndex.value = index
  const next = Math.min(100, Math.max(0, position))

  if (next !== props.gradient.stops[index]?.position) {
    updateStop(index, { position: next })
  }
}
</script>

<template>
  <div class="gradient-editor">
    <div ref="track" class="gradient-track" role="group" aria-label="Gradient stops">
      <div class="gradient-track-fill" :style="{ backgroundImage: trackFill }"></div>
      <button
        v-for="(stop, index) in stopsOnTrack"
        :key="index"
        class="gradient-marker"
        type="button"
        :aria-label="`Stop ${index + 1}, ${stop.position}%`"
        :aria-pressed="index === selectedIndex"
        :style="{ left: `${stop.position}%`, '--stop-color': stop.color }"
        @click="activeIndex = index"
        @keydown="moveByKey($event, index, stop.position)"
        @pointerdown="startDrag($event, index)"
        @pointermove="moveStop"
        @pointerup="finishDrag"
        @pointercancel="finishDrag"
        @lostpointercapture="finishDrag"
      ></button>
    </div>
    <div v-if="selectedStop" class="style-pair">
      <div class="style-field style-field-wide">
        <label for="gradient-stop-hex">Stop color</label>
        <div class="style-input">
          <input
            class="style-swatch"
            aria-label="Choose stop color"
            type="color"
            :value="selectedStop.color"
            @change="
              updateStop(selectedIndex, { color: ($event.currentTarget as HTMLInputElement).value })
            "
          />
          <input
            id="gradient-stop-hex"
            type="text"
            maxlength="7"
            :value="selectedStop.color"
            @change="changeHex"
          />
        </div>
      </div>
      <label class="style-field">
        Position
        <span class="style-input">
          <input
            type="number"
            min="0"
            max="100"
            step="any"
            :value="selectedStop.position"
            @change="
              changeNumber($event, selectedStop.position, (position) =>
                updateStop(selectedIndex, { position }),
              )
            "
          />
          <span>%</span>
        </span>
      </label>
      <label class="style-field">
        Angle
        <span class="style-input">
          <input
            type="number"
            min="0"
            max="360"
            step="any"
            :value="gradient.angle"
            @change="
              changeNumber($event, gradient.angle, (angle) =>
                emit('change', { ...gradient, angle }),
              )
            "
          />
          <span>°</span>
        </span>
      </label>
      <div class="gradient-actions">
        <button
          class="workspace-button workspace-icon-button"
          type="button"
          aria-label="Add gradient stop"
          title="Add stop"
          :disabled="gradient.stops.length >= maxGradientStops"
          @click="addStop"
        >
          <WorkspaceIcon name="plus" />
        </button>
        <button
          class="workspace-button workspace-icon-button"
          type="button"
          aria-label="Remove selected gradient stop"
          title="Remove selected stop"
          :disabled="gradient.stops.length <= 2"
          @click="removeStop"
        >
          <WorkspaceIcon name="trash" />
        </button>
      </div>
    </div>
  </div>
</template>
