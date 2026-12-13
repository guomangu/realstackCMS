import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import type { RenderedPage } from '../types';
import type { SiteThemeConfig } from '../types-base';
import { ThemeOverrideContext } from '@/hooks/theme-override-context';
import { SiteVarsContext } from './site-vars-context';
import { GenericPageRenderer } from './generic-page-renderer';
import { SocialPageRenderer } from './social-page-renderer';
import { isSocialCommunitySite } from './social-site';
import { readStoredVisitorMode, resolveEffectiveThemeColors, syncDocumentThemeVars, ThemeModeContext, writeStoredVisitorMode, type ThemeMode } from './theme-mode-switcher';

const SOCIAL_COLORS = { background: '#faf9f6', surface: '#ffffff', text: '#26231f', textSecondary: '#706a63', border: '#e7e5e4', accent: '#c13584' };
export function PageRenderer({ rendered }: { rendered: RenderedPage }) {
  const { site, page } = rendered, siteTheme = (rendered.siteTheme ?? site.themeTokens) as unknown as Partial<SiteThemeConfig>;
  const socialRecipe = isSocialCommunitySite(site);
  const [mode, setMode] = useState<ThemeMode>(() => readStoredVisitorMode(site.slug) ?? siteTheme.mode ?? 'dark');
  const colors = useMemo(() => resolveEffectiveThemeColors(mode, siteTheme), [mode, siteTheme]);
  const pageColors = socialRecipe ? SOCIAL_COLORS : colors;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.title = String(rendered.seo?.title ?? page?.title ?? site.name);
    const description = typeof rendered.seo?.description === 'string' ? rendered.seo.description : '';
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) { meta ??= document.head.appendChild(document.createElement('meta')); meta.name = 'description'; meta.content = description; }
    const canonical = typeof rendered.seo?.canonical === 'string' ? rendered.seo.canonical : '';
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) { link ??= document.head.appendChild(document.createElement('link')); link.rel = 'canonical'; link.href = canonical; }
  }, [rendered.seo, page?.title, site.name]);
  useEffect(() => { writeStoredVisitorMode(site.slug, mode); }, [site.slug, mode]);
  useEffect(() => { syncDocumentThemeVars(pageColors); }, [pageColors]);
  return <SiteVarsContext.Provider value={{ ...site.siteVariables, ...siteTheme.variables?.customVars }}>
    <ThemeModeContext.Provider value={{ mode, onChange: setMode }}>
      <ThemeOverrideContext.Provider value={{ ...pageColors, backgroundElement: pageColors.surface }}>
        {socialRecipe ? <SocialPageRenderer rendered={rendered}/> : <GenericPageRenderer rendered={rendered} siteTheme={siteTheme} mode={mode} onChange={setMode} colors={colors}/>}
      </ThemeOverrideContext.Provider>
    </ThemeModeContext.Provider>
  </SiteVarsContext.Provider>;
}
