<script setup lang="ts">
import StoreIcon from '../StoreIcon.vue'

defineProps<{ text: string }>()
</script>

<template>
  <span class="store-icon">
    <StoreIcon :name="text" />
  </span>
</template>
