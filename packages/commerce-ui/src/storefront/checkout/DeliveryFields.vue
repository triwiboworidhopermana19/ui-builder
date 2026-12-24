<script setup lang="ts">
import { computed } from 'vue'
import type { Delivery } from './usePrototypeCommerce'
import { deliveryFields } from '@ui-builder/commerce/deliveryFields'
import { payOnDeliveryLabel } from '@ui-builder/commerce/orderPayment'

const props = defineProps<{ delivery: Delivery; disabled?: boolean; paymentText?: string }>()
const emit = defineEmits<{ updateField: [field: keyof Delivery, value: string] }>()
const fields = deliveryFields.map((field) => ({
  ...field,
  model: computed({
    get: () => props.delivery[field.key],
    set: (value: string) => emit('updateField', field.key, value),
  }),
}))
</script>

<template>
  <label v-for="field in fields" :key="field.key" class="grid gap-1 text-sm font-semibold">
    {{ field.label }}
    <input
      v-model.trim="field.model.value"
      :name="field.key"
      :type="field.key === 'email' ? 'email' : 'text'"
      autocomplete="off"
      :maxlength="field.max"
      :disabled="disabled"
      class="min-h-10 min-w-0 rounded-md border border-field-edge bg-white px-3 font-normal"
      required
    />
  </label>
  <p class="m-0 rounded-md bg-control p-3 text-sm">
    {{ paymentText || 'Payment method' }} <strong>{{ payOnDeliveryLabel }}</strong>
  </p>
</template>
