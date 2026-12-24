<script setup lang="ts">
import { h, type VNode } from 'vue'
import { renderFileTree, type FileTreeProps } from './file-tree.ts'

const props = defineProps<FileTreeProps>()

const Tree = () =>
  renderFileTree<VNode>(props, (tag, attrs, ...children) => {
    const path = attrs['data-file-path']

    return h(tag, { ...attrs, key: typeof path === 'string' ? path : undefined }, children)
  })
</script>

<template>
  <Tree />
</template>
