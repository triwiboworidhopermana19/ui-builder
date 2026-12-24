<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <p class="m-0 text-xs text-muted">{{ text }}</p>
</template>
