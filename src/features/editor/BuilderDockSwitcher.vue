<script setup lang="ts" generic="Panel extends string">
import { nextTick, onMounted, onUnmounted, ref, useId, useTemplateRef, watch } from 'vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

defineProps<{
  panels: readonly {
    id: Panel
    label: string
    icon?: InstanceType<typeof WorkspaceIcon>['$props']['name']
  }[]
  label: string
  scrollLabel: string
}>()
const panel = defineModel<Panel>({ required: true })
const group = useTemplateRef('group')
const viewport = useTemplateRef('viewport')
const track = useTemplateRef('track')
const viewportId = useId()
const overflowing = ref(false)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
let observer: ResizeObserver | undefined

function measure() {
  if (!group.value || !viewport.value || !track.value) {
    return
  }

  overflowing.value = track.value.scrollWidth > group.value.clientWidth
  const { scrollLeft, scrollWidth, clientWidth } = viewport.value
  canScrollLeft.value = scrollLeft > 1
  canScrollRight.value = scrollWidth - clientWidth - scrollLeft > 1
}

function scroll(direction: -1 | 1) {
  if (direction < 0 ? !canScrollLeft.value : !canScrollRight.value) {
    return
  }

  const target = viewport.value
  target?.scrollBy({ left: direction * Math.round(target.clientWidth * 0.65) })
}

function showActive() {
  const target = viewport.value
  const active = track.value?.querySelector('button[aria-pressed="true"]')

  if (!target || !active) {
    return
  }

  const { left, right } = target.getBoundingClientRect()
  const bounds = active.getBoundingClientRect()

  if (bounds.left < left) {
    target.scrollBy({ left: bounds.left - left })
  } else if (bounds.right > right) {
    target.scrollBy({ left: bounds.right - right })
  }
}

onMounted(() => {
  observer = new ResizeObserver(measure)

  for (const element of [group.value, viewport.value, track.value]) {
    if (element) {
      observer.observe(element)
    }
  }
})
onUnmounted(() => observer?.disconnect())
watch([panel, overflowing], () => void nextTick(showActive))
</script>

<template>
  <div ref="group" class="workspace-dock-switch" role="group" :aria-label="label">
    <button
      v-if="overflowing"
      class="workspace-button dock-scroll-arrow"
      type="button"
      :aria-controls="viewportId"
      :aria-label="`Scroll ${scrollLabel} tabs left`"
      :title="`Scroll ${scrollLabel} tabs left`"
      :aria-disabled="!canScrollLeft"
      @click="scroll(-1)"
    >
      <WorkspaceIcon name="chevron" class="rotate-180" />
    </button>
    <div :id="viewportId" ref="viewport" class="dock-tabs-viewport" @scroll.passive="measure">
      <div ref="track" class="dock-tabs-track">
        <button
          v-for="item in panels"
          :key="item.id"
          class="workspace-button"
          type="button"
          :aria-pressed="panel === item.id"
          @click="panel = item.id"
        >
          <WorkspaceIcon v-if="item.icon" :name="item.icon" />
          {{ item.label }}
        </button>
      </div>
    </div>
    <button
      v-if="overflowing"
      class="workspace-button dock-scroll-arrow"
      type="button"
      :aria-controls="viewportId"
      :aria-label="`Scroll ${scrollLabel} tabs right`"
      :title="`Scroll ${scrollLabel} tabs right`"
      :aria-disabled="!canScrollRight"
      @click="scroll(1)"
    >
      <WorkspaceIcon name="chevron" />
    </button>
  </div>
</template>
