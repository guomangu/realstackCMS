export type ThemeMode = 'dark' | 'dim' | 'light'
export const SITE_THEME_MODES: Record<ThemeMode, Record<string, string>> = {
  dark: { background: '#0f172a', surface: '#1e293b', text: '#f1f5f9', border: '#334155', accent: '#6366f1' },
  dim: { background: '#1e293b', surface: '#283548', text: '#e2e8f0', border: '#475569', accent: '#818cf8' },
  light: { background: '#f8fafc', surface: '#eef2f6', text: '#1e293b', border: '#cbd5e1', accent: '#4f46e5' },
}
export interface SiteTheme { mode: ThemeMode; colors: Record<string, string>; allowUserModeSwitch: boolean; variables: { backgroundImageUrl?: string; backgroundVideoUrl?: string; logoUrl?: string; customVars: Record<string, unknown> } }
const safeHex = (value: unknown, fallback: string) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) && value.toLowerCase() !== '#000000' && value.toLowerCase() !== '#ffffff' ? value : fallback
export function normalizeSiteTheme(tokens: Record<string, unknown> = {}, siteVariables: Record<string, unknown> = {}): SiteTheme {
  const mode = (['dark', 'dim', 'light'].includes(String(tokens.mode)) ? tokens.mode : 'dark') as ThemeMode
  const defaults = SITE_THEME_MODES[mode], supplied = (tokens.colors && typeof tokens.colors === 'object' ? tokens.colors : tokens) as Record<string, unknown>
  const colors = Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, safeHex(supplied[k], v)]))
  const customVars = siteVariables.customVars && typeof siteVariables.customVars === 'object' ? siteVariables.customVars as Record<string, unknown> : {}
  return { mode, colors, allowUserModeSwitch: tokens.allowUserModeSwitch !== false, variables: { backgroundImageUrl: asString(siteVariables.backgroundImageUrl), backgroundVideoUrl: asString(siteVariables.backgroundVideoUrl), logoUrl: asString(siteVariables.logoUrl), customVars } }
}
const asString = (v: unknown) => typeof v === 'string' ? v : undefined
export function interpolateSiteVars<T>(value: T, variables: Record<string, unknown>): T {
  if (typeof value === 'string') return value.replace(/\{\{var\.([\w.-]+)\}\}/g, (_m, key: string) => lookup(variables, key)) as T
  if (Array.isArray(value)) return value.map((v) => interpolateSiteVars(v, variables)) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, interpolateSiteVars(v, variables)])) as T
  return value
}
function lookup(vars: Record<string, unknown>, path: string): string {
  let value: unknown = vars
  for (const key of path.split('.')) { if (['__proto__', 'prototype', 'constructor'].includes(key) || !value || typeof value !== 'object') return ''; value = (value as Record<string, unknown>)[key] }
  return value == null || typeof value === 'object' ? '' : String(value)
}
export function buildSiteThemeCss(theme: SiteTheme): string {
  const c = theme.colors
  const css = `:root{--rs-bg:${c.background};--rs-surface:${c.surface};--rs-text:${c.text};--rs-border:${c.border};--rs-accent:${c.accent}}`
  return css.replace(/<\/style/gi, '<\\/style')
}
export function contrastRatio(hexA: string, hexB: string): number {
  const luminance = (hex: string): number | null => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return null
    const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  }
  const a = luminance(hexA), b = luminance(hexB)
  if (a === null || b === null) return 1
  return Math.max(1, Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100)
}
function escapeAttr(s: string): string { return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!) }
export function renderSiteBackdrop(theme: SiteTheme): string {
  const video = safeMedia(theme.variables.backgroundVideoUrl), image = safeMedia(theme.variables.backgroundImageUrl)
  if (video) return `<video class="rs-site-backdrop" src="${escapeAttr(video)}" autoplay muted loop playsinline></video>`
  if (image) return `<img class="rs-site-backdrop" src="${escapeAttr(image)}" alt=""/>`
  return ''
}
function safeMedia(value: string | undefined): string | undefined {
  return value && (/^https?:\/\/[^\s"'<>]+$/i.test(value) || /^\/api\/v1\/media\/[A-Za-z0-9_./-]+$/.test(value)) && !value.includes('..') ? value : undefined
}
