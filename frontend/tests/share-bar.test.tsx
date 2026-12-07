import React, { type ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { SHARE_BAR_WIDGET, COMMUNITY_WIDGET_CATALOG, explicitPropsForType } from '@/cms/studio/canvas/community-catalog';
import { ShareBarWidget } from '@/cms/renderer/share-bar-widget';

vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: undefined }) }));
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode; testID?: string }) => <div data-testid={p.testID}>{p.children}</div>, Pressable: (p: { children: ReactNode; testID?: string }) => <button data-testid={p.testID}>{p.children}</button>, Platform: { OS: 'web' } }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; testID?: string; onPress?: () => void }) => <button data-testid={p.testID} onClick={p.onPress}>{p.children}</button> }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode; testID?: string }) => <span data-testid={p.testID}>{p.children}</span> }));

describe('share bar', () => {
 it('catalogs the widget and explicit props', () => {
  expect(COMMUNITY_WIDGET_CATALOG).toContain(SHARE_BAR_WIDGET);
  expect(explicitPropsForType('ui.share_bar')).toEqual(['path', 'title', 'label']);
 });
 it('copies the share URL and exposes RSS and JSON links', async () => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
  render(<ShareBarWidget siteSlug="demo" path="/guide" />);
  expect(screen.getByTestId('share-bar-widget')).toBeTruthy();
  fireEvent.click(screen.getByTestId('share-copy-btn'));
  expect(await screen.findByTestId('share-copy-status')).toBeTruthy();
  await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith('/s/demo/guide'));
  expect(screen.getByText('RSS').closest('a')?.getAttribute('href')).toBe('/api/v1/render/demo/feed.xml');
  expect(screen.getByText('JSON Feed').closest('a')?.getAttribute('href')).toBe('/api/v1/render/demo/feed.json');
 });
});
