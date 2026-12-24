<script setup lang="ts">
import { useDashboard } from '../dashboard-scope'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

defineProps<{ text: string; description?: string }>()

const dashboard = useDashboard()
</script>

<template>
  <header class="dashboard-heading">
    <div>
      <h2>{{ text }}</h2>
      <p v-if="description">{{ description }}</p>
    </div>
    <label v-if="dashboard" class="dashboard-period">
      <WorkspaceIcon name="calendar" />
      <span class="sr-only">Date range</span>
      <select v-model="dashboard.period.value">
        <option value="all">All available dates</option>
        <option value="28">Last 28 days</option>
        <option value="14">Last 14 days</option>
        <option value="7">Last 7 days</option>
      </select>
    </label>
  </header>
</template>
