export type SiteThemeMode = 'dark' | 'dim' | 'light'
export type SiteThemeTokens = { mode: SiteThemeMode; background: string; surface: string; text: string; border: string; accent: string; variables: Record<string, unknown> }

const DEFAULTS: Record<SiteThemeMode, Omit<SiteThemeTokens, 'mode' | 'variables'>> = {
  dark: { background: '#0b0f19', surface: '#111827', text: '#f9fafb', border: '#273244', accent: '#6366f1' },
  dim: { background: '#202124', surface: '#292a2d', text: '#e8eaed', border: '#3c4043', accent: '#8ab4f8' },
  light: { background: '#ffffff', surface: '#f8fafc', text: '#111827', border: '#d1d5db', accent: '#4f46e5' },
}

export function resolveSiteThemeTokens(themeTokens: Record<string, unknown> = {}, siteVariables: Record<string, unknown> = {}): SiteThemeTokens {
  const mode = ['dark', 'dim', 'light'].includes(String(themeTokens.mode)) ? themeTokens.mode as SiteThemeMode : 'dark'
  const colors = themeTokens.colors && typeof themeTokens.colors === 'object' ? themeTokens.colors as Record<string, unknown> : {}
  const result = { ...DEFAULTS[mode] }
  for (const key of Object.keys(result) as (keyof typeof result)[]) {
    const value = themeTokens[key] ?? colors[key]
    if (typeof value === 'string') result[key] = value
  }
  const variables = themeTokens.variables && typeof themeTokens.variables === 'object' ? themeTokens.variables as Record<string, unknown> : {}
  return { mode, ...result, variables: { ...variables, ...siteVariables } }
}

export function interpolateSiteVariables(text: string, variables: Record<string, unknown>): string {
  return text.replace(/\{\{\s*var\.([\w.-]+)\s*\}\}/g, (_match, key: string) => {
    const value = key.split('.').reduce<unknown>((current, part) => current && typeof current === 'object' ? (current as Record<string, unknown>)[part] : undefined, variables)
    return value === null || value === undefined ? '' : String(value)
  })
}
