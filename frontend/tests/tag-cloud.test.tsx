import React, { type ReactNode } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { TagCloudWidget } from '@/cms/renderer/tag-cloud-widget';
import { ContributorsGridWidget } from '@/cms/renderer/contributors-grid-widget';

const community = vi.hoisted(() => ({ tags: vi.fn(), searchPublic: vi.fn(), contributors: vi.fn() }));
vi.mock('@/cms/api/cms-community-client', () => ({ cmsCommunity: community }));
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode; testID?: string }) => React.createElement('div', { 'data-testid': p.testID }, p.children), Pressable: (p: { children: ReactNode; onPress?: () => void }) => <button onClick={p.onPress}>{p.children}</button>, Platform: { OS: 'web' }, StyleSheet: { flatten: (v: unknown) => v } }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a> }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode }) => <span>{p.children}</span> }));

describe('tag cloud', () => {
 it('renders pills, searches on click, and links matching documents', async () => {
  community.tags.mockResolvedValue({ items: [{ tag: 'science', count: 4 }] });
  community.searchPublic.mockResolvedValue({ items: [{ id: 'doc', title: 'Research', url: '/article/research' }] });
  const screen = render(<TagCloudWidget siteSlug="demo" />);
  const pill = await screen.findByText('#science (4)');
  fireEvent.click(pill);
  expect(await screen.findByText('Research')).toBeTruthy();
  await waitFor(() => expect(community.searchPublic).toHaveBeenCalledWith('demo', '', undefined, 5, 'science'));
  expect(screen.getByRole('link').getAttribute('href')).toBe('/s/demo/article/research');
 });
 it('does not link unsafe contributor handles', async () => {
  cleanup();
  community.contributors.mockResolvedValue({ items: [{ handle: 'bad/handle', displayName: 'Unsafe', postCount: 0, wikiCount: 0, totalLikes: 0 }] });
  const screen = render(<ContributorsGridWidget siteSlug="demo" />);
  expect(await screen.findByText('@Unsafe')).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
 });
});
