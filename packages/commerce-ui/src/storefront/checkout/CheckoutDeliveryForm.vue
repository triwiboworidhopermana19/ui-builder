<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { Delivery } from './usePrototypeCommerce'
import DeliveryFields from './DeliveryFields.vue'

defineProps<{
  delivery: Delivery
  disabled: boolean
  error: string
  paymentText?: string
}>()
const emit = defineEmits<{
  submit: [form: HTMLFormElement]
  updateField: [field: keyof Delivery, value: string]
}>()
defineSlots<{
  beforeFields?: () => unknown
  afterFields?: () => unknown
  actions: (props: { submit: () => void }) => unknown
}>()

const form = useTemplateRef('form')

function submit() {
  if (form.value) emit('submit', form.value)
}

function submitOnEnter(event: KeyboardEvent) {
  // The preview iframe blocks native form submission.
  if ((event.target as HTMLElement | null)?.tagName !== 'INPUT' || event.isComposing) return

  event.preventDefault()
  submit()
}
</script>

<template>
  <form ref="form" class="grid gap-3" @submit.prevent="submit" @keydown.enter="submitOnEnter">
    <p class="m-0 text-sm text-muted">Demo checkout. Use sample delivery details.</p>
    <slot name="beforeFields" />
    <DeliveryFields
      :delivery="delivery"
      :disabled="disabled"
      :payment-text="paymentText"
      @update-field="(field, value) => emit('updateField', field, value)"
    />
    <slot name="afterFields" />
    <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
    <slot name="actions" :submit="submit" />
  </form>
</template>
