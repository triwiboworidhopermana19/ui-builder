import type { BlockTone } from '@ui-builder/project-preset/componentDefinitions'

export const toneClasses: Record<BlockTone, string> = {
  neutral: 'border-edge bg-control text-ink',
  info: 'border-sky-200 bg-sky-50 text-sky-950',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  warning: 'border-amber-200 bg-amber-50 text-amber-950',
}
