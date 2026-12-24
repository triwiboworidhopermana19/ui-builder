<script setup lang="ts">
import { h, type VNode } from 'vue'
import { renderCodePanel, type CodePanelProps } from './render-code-panel.ts'

const props = defineProps<CodePanelProps>()

const Panel = () =>
  renderCodePanel<VNode>(props, (tag, attrs, ...children) => h(tag, attrs, children))
</script>

<template>
  <Panel />
</template>
