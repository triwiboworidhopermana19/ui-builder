<script setup lang="ts">
import { maxMotionTime, type LayerAppearance, type LayerMotion } from '@ui-builder/core/layerStyle'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ motion: LayerAppearance['motion'] }>()
const emit = defineEmits<{ change: [motion: LayerMotion | null] }>()
const motionLabels = { fade: 'Fade in', rise: 'Rise', scale: 'Scale in' } as const

function changePreset(event: Event) {
  const preset = (event.currentTarget as HTMLSelectElement).value
  emit(
    'change',
    preset === 'fade' || preset === 'rise' || preset === 'scale'
      ? { duration: 500, delay: 0, ...props.motion, preset }
      : null,
  )
}

function changeTime(event: Event, key: 'duration' | 'delay') {
  const input = event.currentTarget as HTMLInputElement
  const current = props.motion

  if (!current) {
    return
  }
  if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
    emit('change', { ...current, [key]: input.valueAsNumber })
  } else {
    input.value = String(current[key])
  }
}
</script>

<template>
  <details class="style-section">
    <summary>
      Motion
      <span v-if="motion" class="style-summary-detail">{{ motionLabels[motion.preset] }}</span>
      <WorkspaceIcon name="chevron" />
    </summary>
    <div class="style-section-content">
      <label class="style-field">
        Preview animation
        <span class="style-input">
          <select :value="motion?.preset ?? ''" @change="changePreset">
            <option value="">None</option>
            <option v-for="(label, preset) in motionLabels" :key="preset" :value="preset">
              {{ label }}
            </option>
          </select>
        </span>
      </label>
      <div v-if="motion" class="style-pair">
        <label class="style-field">
          Duration
          <span class="style-input">
            <input
              type="number"
              min="100"
              :max="maxMotionTime"
              :value="motion.duration"
              @change="changeTime($event, 'duration')"
            />
            <span>ms</span>
          </span>
        </label>
        <label class="style-field">
          Delay
          <span class="style-input">
            <input
              type="number"
              min="0"
              :max="maxMotionTime"
              :value="motion.delay"
              @change="changeTime($event, 'delay')"
            />
            <span>ms</span>
          </span>
        </label>
      </div>
    </div>
  </details>
</template>
