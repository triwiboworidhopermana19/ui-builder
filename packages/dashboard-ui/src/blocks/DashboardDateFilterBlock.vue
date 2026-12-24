<script setup lang="ts">
import { ref } from 'vue'
import { dashboardPeriods, type DashboardPeriod } from '@ui-builder/dashboard/dashboardOptions'
import { useDashboard } from '../dashboard-scope'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

defineProps<{ text: string }>()

const dashboard = useDashboard()
const localPeriod = ref<DashboardPeriod>('all')

function change(event: Event) {
  const value = (event.currentTarget as HTMLSelectElement).value as DashboardPeriod

  if (dashboard?.value) {
    dashboard.value.period.value = value
  } else {
    localPeriod.value = value
  }
}
</script>

<template>
  <label class="dashboard-period">
    <WorkspaceIcon name="calendar" />
    <span class="sr-only">{{ text || 'Date range' }}</span>
    <select :value="dashboard?.period.value ?? localPeriod" @change="change">
      <option v-for="period in dashboardPeriods" :key="period.value" :value="period.value">
        {{ period.label }}
      </option>
    </select>
  </label>
</template>
