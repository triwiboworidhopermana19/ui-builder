<script setup lang="ts">
defineProps<{ name: 'back' | 'share' | 'chevron' }>()
</script>

<template>
  <template v-if="name === 'back'">{{back}}</template>
  <template v-else-if="name === 'share'">{{share}}</template>
  <template v-else>{{chevron}}</template>
</template>
