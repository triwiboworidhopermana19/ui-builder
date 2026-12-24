<script setup lang="ts">
import { computed, useId } from 'vue'
import { parseRankingRows } from '@ui-builder/dashboard/analyticsData'

const props = defineProps<{
  text: string
  description?: string
  dataRows?: string
  rankingUnit?: string
  bareData?: boolean
}>()

const caption = useId()
const number = new Intl.NumberFormat()

const rows = computed(() => parseRankingRows(props.dataRows ?? ''))
const highest = computed(() => Math.max(1, ...rows.value.map(({ value }) => value)))
</script>

<template>
  <figure :aria-labelledby="caption" :class="bareData ? 'm-0 min-w-0' : 'analytics-panel'">
    <figcaption :id="caption" :class="bareData ? 'sr-only' : 'mb-3'">
      <h3 class="m-0 font-semibold">{{ text || 'Ranked list' }}</h3>
      <p v-if="description" class="mt-1 mb-0 text-sm text-muted">{{ description }}</p>
    </figcaption>
    <ol v-if="rows.length" class="ranked-report" role="list">
      <li v-for="({ label, value }, index) in rows" :key="index">
        <span class="ranked-report-label">{{ label }}</span>
        <strong class="ranked-report-value">
          {{ number.format(value) }}<small v-if="rankingUnit"> {{ rankingUnit }}</small>
        </strong>
        <span class="ranked-report-track" aria-hidden="true">
          <span :style="{ inlineSize: (value / highest) * 100 + '%' }"></span>
        </span>
      </li>
    </ol>
    <p v-else class="m-0 text-sm text-muted">No ranked results yet.</p>
  </figure>
</template>
