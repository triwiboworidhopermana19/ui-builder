<script setup lang="ts">
import { useDashboard } from '../dashboard-scope'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

defineProps<{ text: string; description?: string }>()

const dashboard = useDashboard()
</script>

<template>
  <section class="analytics-panel dashboard-summary">
    <div class="dashboard-summary-copy">
      <h3>{{ text }}</h3>
      <p v-if="description">{{ description }}</p>
      <dl v-if="dashboard" class="dashboard-summary-metrics">
        <div>
          <dt>Orders</dt>
          <dd>{{ dashboard.metrics.value.orders }}</dd>
        </div>
        <div>
          <dt>Conversion</dt>
          <dd>{{ dashboard.metrics.value.conversion }}</dd>
        </div>
      </dl>
    </div>
    <span class="dashboard-summary-mark" aria-hidden="true">
      <WorkspaceIcon name="storefront" />
    </span>
  </section>
</template>
