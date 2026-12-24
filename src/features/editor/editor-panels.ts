export type EditorPanels = {
  layers?: string
  library?: string | false
  reuse?: string | false
}

const defaultPanels = [
  { id: 'layers', label: 'Layers' },
  { id: 'library', label: 'Library' },
  { id: 'reuse', label: 'Reuse' },
] as const

export type EditorPanel = (typeof defaultPanels)[number]['id']

export function editorPanelTabs(settings: EditorPanels | undefined, editingMain: boolean) {
  return defaultPanels.flatMap(({ id, label }) => {
    const customLabel = settings?.[id]

    if (customLabel === false || (id === 'reuse' && editingMain)) {
      return []
    }

    return [{ id, label: customLabel?.trim() || label }]
  })
}
