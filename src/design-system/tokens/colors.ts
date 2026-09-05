export const colors = {
  background: '#eef2f6',
  surface: '#ffffff',
  border: '#e2e8f0',
  text: '#1e293b',
  textMuted: '#64748b',
  primary: '#ea580c',
  primaryHover: '#c2410c',
  primarySoft: '#fff1e6',
  danger: '#dc2626',
  warning: '#d97706',
  success: '#16a34a',
  info: '#2563eb',
  sidebarBackground: '#16212f',
  sidebarText: '#cbd5e1',
  sidebarTextMuted: '#8291a3',
  sidebarActiveBackground: 'rgba(255, 255, 255, 0.08)',
} as const

export type ColorToken = keyof typeof colors
