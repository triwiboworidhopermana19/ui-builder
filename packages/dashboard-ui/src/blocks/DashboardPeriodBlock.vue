<script setup lang="ts">
import { useDashboard } from '../dashboard-scope'

defineProps<{ text: string }>()

const dashboard = useDashboard()
</script>

<template>
  <p class="m-0 text-sm text-muted">
    {{ [text, dashboard?.periodLabel.value].filter(Boolean).join(' · ') }}
  </p>
</template>
