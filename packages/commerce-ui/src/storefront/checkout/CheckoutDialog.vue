<script setup lang="ts">
import { computed, inject, nextTick, ref, useTemplateRef } from 'vue'
import type { OrderItem } from './usePrototypeCommerce'
import { storefrontKey } from '../storefront'
import { useCheckoutOrder } from './useCheckoutOrder'
import CartItemsBlock from '../blocks/CartItemsBlock.vue'
import CheckoutDeliveryForm from './CheckoutDeliveryForm.vue'
import OrderReceiptDetails from './OrderReceiptDetails.vue'
import OrderTotalsBlock from '../blocks/OrderTotalsBlock.vue'

const storefront = inject(storefrontKey)
const dialog = useTemplateRef('dialog')
const heading = useTemplateRef('heading')
const step = ref<'bag' | 'delivery' | 'receipt'>('bag')
const {
  receipt,
  directItem,
  error,
  submitting,
  delivery,
  updateDeliveryField,
  cart,
  items,
  canOrder,
  reset,
  placeOrder,
} = useCheckoutOrder()
const headingText = computed(
  () =>
    ({ bag: 'Shopping bag', delivery: 'Delivery details', receipt: 'Demo order placed' })[
      step.value
    ],
)
const primaryClass =
  'min-h-10 cursor-pointer rounded-lg border-0 bg-[#244537] px-3 text-sm font-semibold text-white disabled:opacity-60'

function open(item?: OrderItem, initialStep: 'bag' | 'delivery' = 'bag') {
  if (submitting.value) return
  reset(item)
  step.value = item ? 'delivery' : initialStep
  dialog.value?.showModal()
}

async function showStep(next: typeof step.value) {
  step.value = next
  await nextTick()
  heading.value?.focus()
}

async function submitOrder(form: HTMLFormElement) {
  if (placeOrder(form)) await showStep('receipt')
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    :aria-label="headingText"
    class="m-auto max-h-[88vh] w-[min(92vw,32rem)] overflow-y-auto rounded-xl border border-edge bg-white p-5 text-ink shadow-xl backdrop:bg-black/35"
    @cancel="submitting && $event.preventDefault()"
  >
    <div class="grid gap-4">
      <div class="flex items-center justify-between gap-3">
        <h2 ref="heading" tabindex="-1" class="m-0 text-xl">{{ headingText }}</h2>
        <button
          class="toolbar-button text-sm"
          type="button"
          :disabled="submitting"
          @click="dialog?.close()"
        >
          Close
        </button>
      </div>
      <template v-if="step === 'receipt' && receipt">
        <OrderReceiptDetails :receipt="receipt" />
        <button
          type="button"
          class="toolbar-button justify-self-start text-sm"
          @click="dialog?.close()"
        >
          Continue shopping
        </button>
      </template>
      <template v-else-if="step === 'bag'">
        <CartItemsBlock text="Your bag is empty." />
        <OrderTotalsBlock v-if="cart.length" text="" />
        <button
          v-if="cart.length"
          type="button"
          :class="primaryClass"
          :disabled="!canOrder"
          @click="showStep('delivery')"
        >
          Go to checkout
        </button>
      </template>
      <CheckoutDeliveryForm
        v-else
        :delivery="delivery"
        :disabled="submitting"
        :error="error"
        @submit="submitOrder"
        @update-field="updateDeliveryField"
      >
        <template #beforeFields>
          <p v-if="directItem" class="m-0 rounded-md bg-control p-3 text-sm">
            {{ directItem.quantity }} × {{ storefront?.productName(directItem.sku) }}
          </p>
        </template>
        <template #afterFields>
          <OrderTotalsBlock v-if="items.length" :items="items" text="" />
        </template>
        <template #actions="{ submit }">
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="toolbar-button flex-1 text-sm"
              :disabled="submitting"
              @click="directItem ? dialog?.close() : showStep('bag')"
            >
              {{ directItem ? 'Cancel' : 'Back to bag' }}
            </button>
            <button
              type="submit"
              :class="[primaryClass, 'flex-1']"
              :disabled="submitting || !canOrder"
              @click.prevent="submit"
            >
              {{ submitting ? 'Placing demo order…' : 'Place demo order' }}
            </button>
          </div>
        </template>
      </CheckoutDeliveryForm>
    </div>
  </dialog>
</template>
