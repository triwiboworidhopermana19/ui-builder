<script setup lang="ts">
import { nextTick, shallowRef, useId, useTemplateRef } from 'vue'
import ComponentUsage from '../library/ComponentUsage.vue'
import type { PageUsage } from '../library/project-usage'

type CardEditScope = {
  layerId: string
  name: string
  componentName: string
  linkedCount: number
  usedOn: PageUsage[]
}

const emit = defineEmits<{
  choose: [layerId: string, editLinked: boolean]
  openPage: [page: PageUsage]
}>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const id = useId()
const card = shallowRef<CardEditScope>()

async function open(scope: CardEditScope) {
  card.value = scope
  await nextTick()
  dialog.value?.showModal()
}

function close() {
  dialog.value?.close()
}

function choose(editLinked: boolean) {
  if (!card.value) {
    return
  }

  close()
  emit('choose', card.value.layerId, editLinked)
}

function openPage(page: PageUsage) {
  close()
  emit('openPage', page)
}

defineExpose({ open, close })
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="`${id}-heading`"
    :aria-describedby="`${id}-product`"
    class="m-auto max-h-[calc(100dvh-2rem)] w-100 max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-edge bg-white p-5 text-ink shadow-xl backdrop:bg-black/35"
  >
    <h2 :id="`${id}-heading`" class="m-0 text-lg font-semibold">Edit product card</h2>
    <p :id="`${id}-product`" class="mt-1 mb-4 text-sm text-muted">{{ card?.name }}</p>
    <div v-if="card" class="grid gap-2">
      <button
        type="button"
        class="grid cursor-pointer gap-1 rounded-lg border border-edge bg-white p-3 text-left hover:border-accent hover:bg-control"
        :aria-labelledby="`${id}-single`"
        :aria-describedby="`${id}-single-description`"
        autofocus
        @click="choose(false)"
      >
        <span :id="`${id}-single`" class="text-sm font-semibold">Edit this card</span>
        <span :id="`${id}-single-description`" class="text-xs leading-normal text-muted">
          Give this card its own design settings and keep it linked.
        </span>
      </button>
      <button
        type="button"
        class="grid cursor-pointer gap-1 rounded-lg border border-edge bg-white p-3 text-left hover:border-accent hover:bg-control"
        :aria-labelledby="`${id}-all`"
        :aria-describedby="`${id}-all-description`"
        @click="choose(true)"
      >
        <span :id="`${id}-all`" class="text-sm font-semibold">Edit all linked cards</span>
        <span :id="`${id}-all-description`" class="text-xs leading-normal text-muted">
          Update the shared design for {{ card.linkedCount }} linked
          {{ card.linkedCount === 1 ? 'card' : 'cards' }}. Card-specific overrides stay in place.
        </span>
      </button>
      <ComponentUsage
        :name="card.componentName"
        :pages="card.usedOn"
        show-copies
        expanded
        @open-page="openPage"
      />
    </div>
    <div class="mt-4 flex justify-end">
      <button type="button" class="toolbar-button" @click="close">Cancel</button>
    </div>
  </dialog>
</template>
