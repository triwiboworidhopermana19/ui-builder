<script setup lang="ts">
import { computed } from 'vue'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import { formatDashboardTarget } from '@ui-builder/dashboard/dashboardData'
import { useDashboard } from '../dashboard-scope'

const props = withDefaults(
  defineProps<{
    text: string
    description?: string
    dashboardMetric?: BlockProps['dashboardMetric']
    targetValue?: string
    targetActual?: string
  }>(),
  { dashboardMetric: 'manual', targetValue: '500', targetActual: '325' },
)

const dashboard = useDashboard()
const title = computed(() => props.text || 'Target progress')
const progress = computed(() =>
  formatDashboardTarget(
    props.targetValue,
    props.targetActual,
    props.dashboardMetric,
    dashboard?.value?.report.value.totals,
  ),
)
</script>

<template>
  <section class="dashboard-target">
    <h3>{{ title }}</h3>
    <p v-if="description">{{ description }}</p>
    <template v-if="progress">
      <div class="dashboard-target-value">
        <strong>{{ progress.percentage }}</strong>
        <span>of target</span>
      </div>
      <meter min="0" max="1" :value="progress.value" :aria-label="title"></meter>
      <dl>
        <div>
          <dt>Actual</dt>
          <dd>{{ progress.actual }}</dd>
        </div>
        <div>
          <dt>Target</dt>
          <dd>{{ progress.target }}</dd>
        </div>
        <div>
          <dt>Remaining</dt>
          <dd>{{ progress.remaining }}</dd>
        </div>
      </dl>
    </template>
    <p v-else class="dashboard-target-empty">Enter a target greater than zero.</p>
  </section>
</template>
