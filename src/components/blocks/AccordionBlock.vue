<script setup lang="ts">
defineProps<{ text: string; description?: string; initiallyOpen?: boolean }>()
</script>

<template>
  <details class="group rounded-lg border border-edge bg-white" :open="initiallyOpen">
    <summary
      class="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-3 font-semibold hover:bg-control group-open:rounded-b-none focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden"
    >
      {{ text || 'Details' }}
      <span class="shrink-0 text-muted group-open:hidden" aria-hidden="true">+</span>
      <span class="hidden shrink-0 text-muted group-open:inline" aria-hidden="true">−</span>
    </summary>
    <p
      v-if="description"
      class="m-0 border-t border-edge px-4 py-3 leading-relaxed whitespace-pre-wrap text-muted"
    >
      {{ description }}
    </p>
  </details>
</template>
