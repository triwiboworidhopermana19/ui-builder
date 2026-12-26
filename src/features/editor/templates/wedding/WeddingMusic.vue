<script setup lang="ts">
import soundtrack from './invitation.mp3?inline'

defineProps<{ text: string }>()
</script>

<template>
  <div class="wedding-music" lang="id">
    <span>{{ text }}</span>
    <audio :aria-label="text" :src="soundtrack" controls loop preload="none"></audio>
  </div>
</template>
