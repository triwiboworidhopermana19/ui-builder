export interface ExportNotice {
  page: string
  layer: string
  message: string
}

export function addNotice(notices: ExportNotice[], page: string, layer: string, message: string) {
  const alreadyReported = notices.some(
    (notice) => notice.page === page && notice.layer === layer && notice.message === message,
  )

  if (!alreadyReported) {
    notices.push({ page, layer, message })
  }
}
