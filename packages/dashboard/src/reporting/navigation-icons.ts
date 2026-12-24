const sidebarIcons = new Map([
  ['overview', 'layout-dashboard'],
  ['products', 'package'],
  ['categories', 'tags'],
  ['suppliers', 'factory'],
  ['orders', 'clipboard-list'],
  ['customers', 'users'],
  ['order-items', 'list-ordered'],
  ['stock-movements', 'warehouse'],
  ['shipments', 'truck'],
])

export function dashboardNavigationIcon(label: string, authoredIcon?: string) {
  if (authoredIcon) {
    return authoredIcon
  }

  const key = label.trim().toLowerCase().replace(/\s+/g, '-')

  return sidebarIcons.get(key) ?? 'file-text'
}
