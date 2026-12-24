<script setup lang="ts">
import { computed } from 'vue'
import {
  inlineStoreIconPath,
  resolveStoreIcon,
  storeIconAttributes,
} from '@ui-builder/commerce/storeIcons'

const props = defineProps<{ name: string }>()
const icon = computed(() => resolveStoreIcon(props.name))
const inlinePath = computed(() => inlineStoreIconPath(icon.value))
const sprite = `${import.meta.env.BASE_URL}icons/lucide.svg`
</script>

<template>
  <svg v-bind="storeIconAttributes(Boolean(inlinePath))">
    <path v-if="inlinePath" :d="inlinePath" />
    <use v-else :href="`${sprite}#${icon}`" />
  </svg>
</template>
