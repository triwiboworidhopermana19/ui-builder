<script setup lang="ts">
defineProps<{ text: string; lowStock?: boolean; photo?: string }>()
</script>

<template>
  <aside class="inventory-stock-notice" :data-low-stock="String(lowStock === true)">
    <img v-if="photo" :src="photo" alt="" />
    <p>{{ text }}</p>
  </aside>
</template>

<style src="./stock-notice.css"></style>
