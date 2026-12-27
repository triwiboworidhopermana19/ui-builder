<script setup lang="ts">
import { computed, inject, reactive, useId, useTemplateRef } from 'vue'
import { deliveryLocationFields, deliveryLocationLabel } from '@ui-builder/commerce/deliveryFields'
import { storefrontKey } from '../storefront'
import StoreIcon from '../StoreIcon.vue'

const props = defineProps<{ text: string }>()
const storefront = inject(storefrontKey)
const label = computed(() => props.text.trim() || 'Delivery location')
const selection = computed(() =>
  storefront ? deliveryLocationLabel(storefront.deliveryLocation.value) : '',
)
const draft = reactive({ city: '', postalCode: '' })
const dialogId = useId()
const dialog = useTemplateRef('dialog')
const trigger = useTemplateRef('trigger')

function open() {
  if (!storefront?.preview.value || !dialog.value) return

  Object.assign(draft, storefront.deliveryLocation.value)
  dialog.value.showModal()
}

function save() {
  if (storefront?.setDeliveryLocation(draft)) dialog.value?.close()
}

function clear() {
  if (storefront?.setDeliveryLocation({})) dialog.value?.close()
}

function saveOnEnter(event: KeyboardEvent) {
  if (event.isComposing) return

  event.preventDefault()
  save()
}
</script>

<template>
  <div class="delivery-location">
    <button
      ref="trigger"
      class="delivery-location-trigger"
      type="button"
      aria-haspopup="dialog"
      :aria-controls="dialogId"
      :disabled="!storefront?.preview.value"
      @click="open"
    >
      <StoreIcon name="map-pin" />
      <span class="delivery-location-label">
        <span>{{ label }}</span>
        <strong v-if="selection">{{ selection }}</strong>
      </span>
    </button>
    <dialog
      :id="dialogId"
      ref="dialog"
      class="delivery-location-dialog"
      :aria-label="label"
      @close="trigger?.focus({ preventScroll: true })"
    >
      <form @submit.prevent="save">
        <h2>{{ label }}</h2>
        <p>Enter a city, a postal code, or both.</p>
        <label v-for="{ key, label: fieldLabel, max } in deliveryLocationFields" :key="key">
          {{ fieldLabel }}
          <input
            v-model="draft[key]"
            :name="key"
            :maxlength="max"
            autocomplete="off"
            :autofocus="key === 'city'"
            @keydown.enter="saveOnEnter"
          />
        </label>
        <div class="delivery-location-actions">
          <button v-if="selection" type="button" @click="clear">Clear location</button>
          <button type="button" @click="dialog?.close()">Cancel</button>
          <button type="button" class="delivery-location-save" @click="save">Save location</button>
        </div>
      </form>
    </dialog>
  </div>
</template>
