import { exportAdapterApiVersion, type ExportAdapterManifest } from '@ui-builder/codegen'

export const vueExportManifest = {
  apiVersion: exportAdapterApiVersion,
  id: 'vue',
  label: 'Vue source',
  detail: 'Editable Vue pages and components in a runnable Vite project.',
} as const satisfies ExportAdapterManifest
