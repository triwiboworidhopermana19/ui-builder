export const websitePreviewReady = 'ui-builder:website-preview-ready'
export const websitePreviewClose = 'ui-builder:website-preview-close'

export function websitePreviewRequest(project: string, pageId: string, styles: string) {
  return { type: 'ui-builder:website-preview', project, pageId, styles } as const
}

export function readWebsitePreviewRequest(value: unknown) {
  if (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'ui-builder:website-preview' &&
    'project' in value &&
    typeof value.project === 'string' &&
    'pageId' in value &&
    typeof value.pageId === 'string' &&
    'styles' in value &&
    typeof value.styles === 'string'
  ) {
    return websitePreviewRequest(value.project, value.pageId, value.styles)
  }
}
