import React, { type ReactNode } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { ActivityFeedWidget } from '@/cms/renderer/activity-feed-widget';

const api = vi.hoisted(() => ({ activity: vi.fn() }));
vi.mock('@/cms/api/cms-community-client', () => ({ cmsCommunity: api }));
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode; testID?: string }) => React.createElement('div', { 'data-testid': p.testID }, p.children), Pressable: (p: { children: ReactNode; onPress?: () => void }) => <button onClick={p.onPress}>{p.children}</button>, Platform: { OS: 'web' }, StyleSheet: { flatten: (v: unknown) => v } }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a> }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode }) => <span>{p.children}</span> }));

describe('activity feed', () => {
 it('renders entries, filters by kind, and links to the item', async () => {
  api.activity.mockResolvedValue({ items: [{ id: 'w1', kind: 'wiki', title: 'Guide', url: '/wiki/guide', excerpt: 'A guide', author: 'Ada', likes: 3 }] });
  const screen = render(<ActivityFeedWidget siteSlug="demo" />);
  expect(await screen.findByText('Activité récente')).toBeTruthy();
  expect(await screen.findByText('Guide')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Wiki' }));
  await waitFor(() => expect(api.activity).toHaveBeenLastCalledWith('demo', { kind: 'wiki', limit: undefined }));
  expect(screen.getByRole('link').getAttribute('href')).toBe('/s/demo/wiki/guide');
  expect(screen.getByText('A guide')).toBeTruthy();
 });
});
