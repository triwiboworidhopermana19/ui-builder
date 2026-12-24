<script setup lang="ts">
import { nextTick, shallowRef, useTemplateRef } from 'vue'
import type { tableRecordDetail } from '@ui-builder/dashboard/analyticsData'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'

defineProps<{
  summaryColumns?: BlockProps['tableSummaryColumnCount']
  detailColumns?: BlockProps['tableDetailColumnCount']
}>()

type RecordDetail = ReturnType<typeof tableRecordDetail>

const record = shallowRef<RecordDetail>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')

async function open(detail: RecordDetail, trigger: HTMLButtonElement) {
  if (dialog.value?.open) {
    return
  }

  record.value = detail

  await nextTick()

  trigger.focus({ preventScroll: true })
  dialog.value?.showModal()

  if (dialog.value) {
    dialog.value.scrollTop = 0
  }
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    class="record-details-dialog"
    :aria-label="record?.title ?? 'Record details'"
  >
    <div class="record-details-back">
      <button type="button" autofocus @click="dialog?.close()">
        <span aria-hidden="true">←</span> Back to list
      </button>
    </div>
    <div v-if="record" class="record-details-content">
      <header>
        <p class="record-details-label">{{ record.label }}</p>
        <h2>{{ record.title }}</h2>
      </header>
      <dl
        v-if="record.summary.length"
        class="record-details-fields record-details-summary"
        :data-record-columns="summaryColumns"
      >
        <div
          v-for="({ label, value, fullWidth }, index) in record.summary"
          :key="index"
          :data-full-width="fullWidth ? '' : undefined"
        >
          <dt>{{ label }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
      <dl
        v-if="record.details.length"
        class="record-details-fields record-details-extra"
        :data-record-columns="detailColumns"
      >
        <div v-for="({ label, value }, index) in record.details" :key="index">
          <dt>{{ label }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
    </div>
  </dialog>
</template>
