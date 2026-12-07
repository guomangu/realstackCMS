import React, { type ReactNode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import type { SiteThemeConfig } from '@/cms/types-base';
import { ThemeLivePreviewCard, wcagContrastRatio } from '@/cms/studio/theme/theme-live-preview-card';
import { BreadcrumbsWidget } from '@/cms/renderer/breadcrumbs-widget';

vi.mock('@/cms/renderer/site-vars-context', () => ({ interpolateVars: (value: string) => value }));
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode; testID?: string; accessibilityRole?: string; accessibilityLabel?: string }) => <div data-testid={p.testID} role={p.accessibilityRole} aria-label={p.accessibilityLabel}>{p.children}</div>, Pressable: (p: { children: ReactNode }) => <button>{p.children}</button>, Platform: { OS: 'web' }, Linking: { openURL: vi.fn() } }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a> }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode; testID?: string }) => <span data-testid={p.testID}>{p.children}</span> }));

const config = (text: string, background: string) => ({ mode: 'light', colors: { text, background, surface: '#fff', border: '#ddd', accent: '#00f' }, variables: { customVars: {}, backgroundVideoUrl: '', backgroundImageUrl: '' } }) as unknown as SiteThemeConfig;
describe('theme contrast and breadcrumbs', () => {
 it('shows AA and low-contrast badges', () => {
  expect(wcagContrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
  const dark = render(<ThemeLivePreviewCard config={config('#111111', '#ffffff')} siteSlug="demo" />);
  expect(screen.getByTestId('theme-contrast-badge').textContent).toContain('✓ AA');
  cleanup();
  render(<ThemeLivePreviewCard config={config('#777777', '#777777')} siteSlug="demo" />);
  expect(screen.getByTestId('theme-contrast-badge').textContent).toContain('⚠ Faible');
  dark.unmount();
 });
 it('renders clickable cumulative breadcrumb links', () => {
  render(<BreadcrumbsWidget siteSlug="demo" path="/s/demo/blog/getting-started" />);
  expect(screen.getByTestId('breadcrumbs-bar').getAttribute('aria-label')).toBe('Fil d’Ariane');
  expect(screen.getByRole('link', { name: 'Accueil' }).getAttribute('href')).toBe('/s/demo');
  expect(screen.getByRole('link', { name: 'blog' }).getAttribute('href')).toBe('/s/demo/blog');
  expect(screen.getByRole('link', { name: 'getting started' }).getAttribute('href')).toBe('/s/demo/blog/getting-started');
 });
});
