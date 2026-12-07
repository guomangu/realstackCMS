import { createContext, useContext, useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import type { SiteThemeConfig } from '@/cms/types-base';
export const THEME_MODES = {
 dark: { background: '#111318', surface: '#1b1e25', text: '#f4f5f7', border: '#383d48', accent: '#a5b4fc' },
 dim: { background: '#292b32', surface: '#373a43', text: '#f2f2f4', border: '#555966', accent: '#c4b5fd' },
 light: { background: '#f8fafc', surface: '#ffffff', text: '#202431', border: '#d9dee8', accent: '#4f46e5' },
} as const;
export type ThemeMode = keyof typeof THEME_MODES;
export const ThemeModeContext = createContext<{ mode: ThemeMode; onChange: (mode: ThemeMode) => void } | null>(null);
const storageKey = (siteSlug: string) => `visitor-theme-mode:${siteSlug}`;
export function readStoredVisitorMode(siteSlug: string): ThemeMode | null {
 try { const value = typeof localStorage === 'undefined' ? null : localStorage.getItem(storageKey(siteSlug)); return value && value in THEME_MODES ? value as ThemeMode : null; } catch { return null; }
}
export function writeStoredVisitorMode(siteSlug: string, mode: ThemeMode): void {
 try { if (typeof localStorage !== 'undefined') localStorage.setItem(storageKey(siteSlug), mode); } catch { /* Stockage privé : le mode reste actif en mémoire. */ }
}
export function resolveEffectiveThemeColors(mode: ThemeMode, siteTheme?: Partial<SiteThemeConfig>) {
 return { ...THEME_MODES[mode], ...(siteTheme?.colors?.accent ? { accent: siteTheme.colors.accent } : {}) };
}
export function ThemeModeSwitcher({ mode: controlledMode, onChange, title = 'Apparence' }: { mode?: ThemeMode; onChange?: (mode: ThemeMode) => void; title?: string }) {
 const context = useContext(ThemeModeContext), [localMode, setLocalMode] = useState<ThemeMode>('dark'), mode = controlledMode ?? context?.mode ?? localMode;
 const select = (value: ThemeMode) => { setLocalMode(value); (onChange ?? context?.onChange)?.(value); };
 return <View accessibilityLabel={title} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{(['dark', 'dim', 'light'] as const).map((value) => <StudioBtn key={value} accessibilityState={{ selected: mode === value }} onPress={() => select(value)}><ThemedText>{mode === value ? '✓ ' : ''}{value === 'dark' ? 'Sombre' : value === 'dim' ? 'Mi-sombre' : 'Clair'}</ThemedText></StudioBtn>)}</View>;
}
