<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ text: string; imageSource?: string }>()
const failed = ref(false)

watch(
  () => props.imageSource,
  () => (failed.value = false),
)
</script>

<template>
  <span
    class="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[#e6eee4] text-sm font-semibold text-[#355342]"
    aria-hidden="true"
  >
    <img
      v-if="imageSource && !failed"
      :src="imageSource"
      alt=""
      class="block size-full object-cover"
      referrerpolicy="no-referrer"
      @error="failed = true"
    />
    <template v-else>{{ text }}</template>
  </span>
</template>
