export const dashboardThemes = {
  admin: {
    label: 'AdminCN',
    background: '#fafafa',
    surface: '#ffffff',
    text: '#18181b',
    accent: '#3f3f46',
    chartColors: ['#7c83a6', '#a97762', '#547f79', '#9c8d5d', '#9c7797'],
  },
  dark: {
    label: 'Dark',
    background: '#101112',
    surface: '#191b1d',
    text: '#f2f5f5',
    accent: '#66ddc6',
  },
  glass: {
    label: 'Glass',
    glass: true,
    background: '#c3bdb0',
    surface: '#f6f6f2',
    text: '#242628',
    accent: '#3c5749',
    chartColors: ['#80947e', '#a16e53', '#687b8a', '#947582', '#a58d5f'],
  },
  pearl: {
    label: 'Pearl Glass',
    glass: true,
    background: '#e8e6ed',
    surface: '#fcfbfd',
    text: '#22212b',
    accent: '#675487',
    chartColors: ['#7799a0', '#b67d90', '#9b7db4', '#a28961', '#718472'],
  },
  aurora: {
    label: 'Aurora Glass',
    glass: true,
    background: '#121322',
    surface: '#454459',
    text: '#f1effa',
    accent: '#c6afff',
    chartColors: ['#65d9e5', '#f3a3c6', '#aab8ff', '#efbc78', '#7ed9ae'],
  },
  atom: {
    label: 'Atom',
    background: '#131821',
    surface: '#1d2532',
    text: '#edf2fa',
    accent: '#75e4bd',
  },
} as const

export type DashboardTheme = keyof typeof dashboardThemes

export function isGlassDashboardTheme(theme: DashboardTheme = 'dark') {
  return 'glass' in dashboardThemes[theme]
}

export const dashboardColors = [
  ['dashboardBackground', 'Background', 'background'],
  ['dashboardSurface', 'Panel', 'surface'],
  ['dashboardText', 'Text', 'text'],
  ['dashboardAccent', 'Accent', 'accent'],
] as const

export type DashboardColorKey = (typeof dashboardColors)[number][0]

export const dashboardGlassControls = {
  dashboardGlassOpacity: {
    label: 'Panel opacity',
    defaultValue: 30,
    max: 100,
    unit: '%',
    cssProperty: '--dashboard-glass-opacity',
  },
  dashboardDrawerOpacity: {
    label: 'Drawer opacity',
    defaultValue: 30,
    max: 100,
    unit: '%',
    cssProperty: '--dashboard-drawer-opacity',
  },
  dashboardDrawerBlur: {
    label: 'Drawer blur',
    defaultValue: 16,
    max: 40,
    unit: 'px',
    cssProperty: '--dashboard-drawer-blur',
  },
} as const

export const dashboardGlassKeys = Object.keys(
  dashboardGlassControls,
) as (keyof typeof dashboardGlassControls)[]
