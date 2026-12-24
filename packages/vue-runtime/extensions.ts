import type { ExtensionComponentDefinition } from '@ui-builder/core'
import type { Component } from 'vue'

export type VueExtensionComponent = ExtensionComponentDefinition & { component: Component }
