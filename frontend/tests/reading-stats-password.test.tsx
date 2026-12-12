import React, { type ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { READING_STATS_WIDGET, COMMUNITY_WIDGET_CATALOG, explicitPropsForType } from '@/cms/studio/canvas/community-catalog';
import { ReadingStatsWidget } from '@/cms/renderer/reading-stats-widget';
import { EndUserPortalScreen } from '@/cms/enduser-portal-screen';

const api = vi.hoisted(() => ({ docStats: vi.fn(), me: vi.fn(), mySubmissions: vi.fn(), changePassword: vi.fn(), list: vi.fn() }));
vi.mock('@/cms/api/cms-community-client', () => ({ cmsCommunity: api }));
vi.mock('@/cms/api/cms-enduser-portal-client', () => ({ cmsEndUserPortal: api }));
vi.mock('@/cms/api/cms-bookmarks-client', () => ({ cmsBookmarks: api }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { readingMinutes: 4, wordCount: 800, likes: 3, commentsCount: 2 } }) }));
vi.mock('@/cms/hooks/use-site-page', () => ({ useSitePage: () => ({ data: null }) }));
vi.mock('@/cms/renderer/page-renderer', () => ({ PageRenderer: () => null }));
vi.mock('@/cms/renderer/notification-feed-widget', () => ({ NotificationFeedWidget: () => null }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a> }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, View: (p: { children: ReactNode; testID?: string }) => <div data-testid={p.testID}>{p.children}</div>, ScrollView: (p: { children: ReactNode }) => <main>{p.children}</main> }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode; testID?: string }) => <span data-testid={p.testID}>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; testID?: string; onPress?: () => void }) => <button data-testid={p.testID} onClick={p.onPress}>{p.children}</button> }));
vi.mock('@/cms/studio/form-field', () => ({ FormField: (p: { label: string; value: string; onChangeText: (value: string) => void }) => <label>{p.label}<input aria-label={p.label} value={p.value} onChange={event => p.onChangeText(event.currentTarget.value)} /></label> }));

describe('reading stats and visitor password', () => {
 it('renders document stats and catalogs the widget', () => {
  expect(COMMUNITY_WIDGET_CATALOG).toContain(READING_STATS_WIDGET);
  expect(explicitPropsForType('ui.reading_stats')).toEqual(['entityUid', 'slug', 'title']);
  render(<ReadingStatsWidget siteSlug="demo" slug="guide" />);
  expect(screen.getByTestId('reading-stats-widget').textContent).toContain('4 min de lecture · 800 mots · 3 réactions · 2 commentaires');
 });
 it('submits the authenticated visitor password change', async () => {
  sessionStorage.setItem('rs:visitor-jwt:demo', 'token');
  api.me.mockResolvedValue({ user: { id: 'u', email: 'user@example.test', username: 'visitor' } }); api.mySubmissions.mockResolvedValue({ items: [] }); api.list.mockResolvedValue({ items: [] }); api.changePassword.mockResolvedValue({ ok: true });
  render(<EndUserPortalScreen siteSlug="demo" />);
  fireEvent.change(await screen.findByLabelText('Mot de passe actuel'), { target: { value: 'old password' } });
  fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'new password' } });
  fireEvent.click(screen.getByTestId('visitor-password-submit'));
  await waitFor(() => expect(api.changePassword).toHaveBeenCalledWith('demo', 'token', { currentPassword: 'old password', newPassword: 'new password' }));
  expect(await screen.findByText('Mot de passe mis à jour.')).toBeTruthy();
 });
});
