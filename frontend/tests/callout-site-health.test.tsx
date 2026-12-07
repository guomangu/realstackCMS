import React, { type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
vi.mock('expo-router/head', () => ({ default: () => null }));
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
import { CALLOUT_BOX_WIDGET, COMMUNITY_WIDGET_CATALOG, explicitPropsForType } from '@/cms/studio/canvas/community-catalog';
import { CalloutBoxWidget } from '@/cms/renderer/callout-box-widget';
import ThemeScreen from '@/app/studio/[siteSlug]/theme';

const api = vi.hoisted(() => ({ get: vi.fn(), siteHealth: vi.fn(), update: vi.fn(), exportPreset: vi.fn() }));
vi.mock('@/cms/api/cms-theme-client', () => ({ cmsTheme: api }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode; testID?: string }) => <div data-testid={p.testID}>{p.children}</div>, ScrollView: (p: { children: ReactNode }) => <main>{p.children}</main>, Pressable: (p: { children: ReactNode }) => <button>{p.children}</button>, Platform: { OS: 'web' }, Linking: { openURL: vi.fn() } }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode; testID?: string }) => <span data-testid={p.testID}>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; testID?: string }) => <button data-testid={p.testID}>{p.children}</button> }));
vi.mock('@/cms/studio/theme/site-theme-editor', () => ({ SiteThemeEditor: () => null }));
vi.mock('@/cms/studio/theme/site-variables-editor', () => ({ SiteVariablesEditor: () => null }));
vi.mock('@/cms/studio/theme/theme-live-preview-card', () => ({ ThemeLivePreviewCard: () => null }));

describe('callout box and site health card', () => {
 it('catalogs and renders a callout variant', () => {
  expect(COMMUNITY_WIDGET_CATALOG).toContain(CALLOUT_BOX_WIDGET);
  expect(explicitPropsForType('ui.callout_box')).toEqual(['variant', 'title', 'text']);
  render(<CalloutBoxWidget variant="warning" title="Attention" text="Sauvegardez vos changements." />);
  expect(screen.getByTestId('callout-box-widget')).toBeTruthy();
  expect(screen.getAllByText('Attention')).toHaveLength(2); expect(screen.getByText('Sauvegardez vos changements.')).toBeTruthy();
 });
 it('shows health metrics from the site health endpoint', async () => {
  api.get.mockResolvedValue({ mode: 'dark', colors: { background: '#111', surface: '#222', text: '#fff', border: '#333', accent: '#f0f' }, variables: { customVars: {} } });
  api.siteHealth.mockResolvedValue({ siteSlug: 'demo', siteName: 'Demo', healthy: true, checks: { entitiesCount: 4, formsCount: 2, publishedPagesCount: 8, draftPagesCount: 1, publishedDocsCount: 14, webhooksCount: 0, themeMode: 'dark', contrastRatio: 16, wcagAA: true } });
  render(<ThemeScreen />);
  expect(await screen.findByTestId('site-health-card')).toBeTruthy();
  expect(screen.getByText('Pages publiées : 8')).toBeTruthy();
  expect(screen.getByText('Formulaires : 2')).toBeTruthy();
  expect(screen.getByText('Documents publiés : 14')).toBeTruthy();
  expect(screen.getByText('✓ WCAG AA')).toBeTruthy();
 });
});
