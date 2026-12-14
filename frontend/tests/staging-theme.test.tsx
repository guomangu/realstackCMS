import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ThemeOverrideContext } from '../src/hooks/theme-override-context';

vi.mock('@/cms/studio/use-studio-site-slug', () => ({ useStudioSiteSlug: () => 'demo' }));
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [{ id: 'draft-1', environment: 'draft', updatedAt: '2026-01-01' }] }, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-headless-collab-client', () => ({ cmsHeadlessCollab: { staging: vi.fn(), diff: vi.fn(), snapshot: vi.fn(), promote: vi.fn() } }));
import StagingScreen from '../src/app/studio/[siteSlug]/staging';

afterEach(cleanup);
const palettes = [
  { mode: 'light', theme: { background: '#f3f5f8', backgroundElement: '#ffffff', surface: '#ffffff', border: '#e2e5eb', text: '#242936', textSecondary: '#687081', accent: '#4945ff' }, bg: 'rgb(255, 255, 255)', border: 'rgb(226, 229, 235)', text: 'rgb(36, 41, 54)' },
  { mode: 'dark', theme: { background: '#17191e', backgroundElement: '#22252c', surface: '#22252c', border: '#383d47', text: '#f3f5f8', textSecondary: '#a5adba', accent: '#e5422b' }, bg: 'rgb(34, 37, 44)', border: 'rgb(56, 61, 71)', text: 'rgb(243, 245, 248)' },
];

describe('Content Staging theme', () => {
  it.each(palettes)('uses $mode theme colors for cards, text, and actions', ({ theme, bg, border, text }) => {
    render(<ThemeOverrideContext.Provider value={theme}><StagingScreen /></ThemeOverrideContext.Provider>);
    const card = screen.getByTestId('staging-card-draft');
    expect(card.style.backgroundColor).toBe(bg); expect(card.style.borderColor).toBe(border);
    expect(screen.getByText('draft').style.color).toBe(text);
    expect(screen.getAllByRole('button', { name: 'Capture snapshot' })[0].style.backgroundColor).toBe(bg);
  });
});
