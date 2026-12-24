<script setup lang="ts">
import { SharedProductPreview } from '@ui-builder/commerce-ui/preview'
import { provideCommercePreview } from './provide-commerce-preview'
import '../../../style.css'
import '@ui-builder/vue-runtime/workspace-icon.css'
import '../editor.css'

provideCommercePreview()
</script>

<template>
  <SharedProductPreview />
</template>
