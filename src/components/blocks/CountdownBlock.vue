<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{ text: string; countdownEnd?: string; description?: string }>()
const now = ref(Date.now())
let interval: ReturnType<typeof setInterval>

onMounted(() => {
  interval = setInterval(() => (now.value = Date.now()), 1000)
})
onUnmounted(() => clearInterval(interval))

const digits = computed(() => {
  const end = props.countdownEnd?.trim() ?? ''
  const daily = /^(?:[01]\d|2[0-3]):[0-5]\dZ$/.test(end)
  const day = new Date(now.value).toISOString().slice(0, 10)
  let deadline = Date.parse(daily ? `${day}T${end}` : end)

  if (daily && deadline <= now.value) {
    deadline += 86_400_000
  }

  const remaining = Math.ceil((deadline - now.value) / 1000)

  if (!(remaining > 0)) {
    return ''
  }

  return [Math.floor(remaining / 3600), Math.floor((remaining % 3600) / 60), remaining % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
})
</script>

<template>
  <span class="offer-clock">
    <span>{{ text }}</span>
    <span class="offer-clock-digits" role="timer">{{ digits || description }}</span>
  </span>
</template>
