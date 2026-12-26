export const viewportDevices = [
  { label: 'Desktop', icon: 'desktop', width: 1280, height: 800 },
  { label: 'Tablet', icon: 'tablet', width: 768, height: 1024 },
  { label: 'Mobile', icon: 'mobile', width: 390, height: 844 },
] as const

export type ViewportDevice = Omit<(typeof viewportDevices)[number], 'width'> & { width: number }
