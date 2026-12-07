import React, { type ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
vi.mock('expo-router/head', () => ({ default: () => null }));
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
import { SITE_NAV_WIDGET, COMMUNITY_WIDGET_CATALOG, explicitPropsForType } from '@/cms/studio/canvas/community-catalog';
import { SiteNavWidget } from '@/cms/renderer/site-nav-widget';
import ThemeScreen from '@/app/studio/[siteSlug]/theme';

const api = vi.hoisted(() => ({ navigation: vi.fn(), get: vi.fn(), update: vi.fn(), exportPreset: vi.fn() }));
vi.mock('@/cms/api/cms-community-client', () => ({ cmsCommunity: api }));
vi.mock('@/cms/api/cms-theme-client', () => ({ cmsTheme: api }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [{ label: 'Accueil', href: '/s/demo' }, { label: 'Wiki', href: '/s/demo/wiki' }] } }) }));
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('@/cms/renderer/site-vars-context', () => ({ interpolateVars: (value: string) => value }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a>, useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('react-native', () => ({ ScrollView: (p: { children: ReactNode }) => <main>{p.children}</main>, View: (p: { children: ReactNode; testID?: string }) => <div data-testid={p.testID}>{p.children}</div>, Pressable: (p: { children: ReactNode }) => <button>{p.children}</button>, Platform: { OS: 'web' }, Linking: { openURL: vi.fn() } }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode; testID?: string }) => <span data-testid={p.testID}>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; testID?: string; onPress?: () => void }) => <button data-testid={p.testID} onClick={p.onPress}>{p.children}</button> }));
vi.mock('@/cms/studio/theme/site-theme-editor', () => ({ SiteThemeEditor: () => null }));
vi.mock('@/cms/studio/theme/site-variables-editor', () => ({ SiteVariablesEditor: () => null }));

describe('site navigation and theme presets', () => {
 it('renders navigation links and catalogs the site nav widget', () => {
  expect(COMMUNITY_WIDGET_CATALOG).toContain(SITE_NAV_WIDGET);
  expect(explicitPropsForType('ui.site_nav')).toEqual(['title', 'orientation']);
  render(<SiteNavWidget siteSlug="demo" title="Menu" orientation="vertical" />);
  expect(screen.getByTestId('site-nav-widget')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Wiki' }).getAttribute('href')).toBe('/s/demo/wiki');
 });
 it('applies a theme preset and displays exported JSON', async () => {
  api.get.mockResolvedValue({ mode: 'dark', colors: { background: '#111827', surface: '#1f2937', text: '#f9fafb', border: '#374151', accent: '#8b5cf6' }, variables: { customVars: {} } });
  api.update.mockImplementation(async (_slug: string, patch: { mode: string }) => ({ mode: patch.mode, colors: { background: '#222', surface: '#333', text: '#fff', border: '#555', accent: '#aaa' }, variables: { customVars: {} } }));
  api.exportPreset.mockResolvedValue({ mode: 'dim' });
  render(<ThemeScreen />);
  fireEvent.click(screen.getByText('Studio Dim'));
  await waitFor(() => expect(api.update).toHaveBeenCalledWith('demo', expect.objectContaining({ mode: 'dim' })));
  fireEvent.click(screen.getByTestId('theme-export-json-btn'));
  expect((await screen.findByTestId('theme-export-output')).textContent).toContain('"mode": "dim"');
 });
});
