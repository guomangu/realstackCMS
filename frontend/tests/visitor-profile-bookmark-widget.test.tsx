import React, { type ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { EndUserPortalScreen } from '@/cms/enduser-portal-screen';
import { BookmarkButtonWidget } from '@/cms/renderer/bookmark-button-widget';

const api = vi.hoisted(() => ({ me: vi.fn(), mySubmissions: vi.fn(), updateMe: vi.fn(), list: vi.fn(), save: vi.fn(), remove: vi.fn() }));
vi.mock('@/cms/api/cms-enduser-portal-client', () => ({ cmsEndUserPortal: api }));
vi.mock('@/cms/api/cms-bookmarks-client', () => ({ cmsBookmarks: api }));
vi.mock('@/cms/hooks/use-site-page', () => ({ useSitePage: () => ({ data: null }) }));
vi.mock('@/cms/renderer/page-renderer', () => ({ PageRenderer: () => null }));
vi.mock('@/cms/renderer/notification-feed-widget', () => ({ NotificationFeedWidget: () => null }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a> }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, View: (p: { children: ReactNode }) => <div>{p.children}</div>, ScrollView: (p: { children: ReactNode }) => <main>{p.children}</main> }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode; type?: string }) => <span>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; onPress?: () => void; testID?: string }) => <button data-testid={p.testID} onClick={p.onPress}>{p.children}</button> }));
vi.mock('@/cms/studio/form-field', () => ({ FormField: (p: { label: string; value: string; onChangeText: (value: string) => void }) => <label>{p.label}<input aria-label={p.label} value={p.value} onChange={event => p.onChangeText(event.currentTarget.value)} /></label> }));

describe('visitor profile and bookmark widget', () => {
 it('updates the logged-in visitor public nickname', async () => {
  sessionStorage.setItem('rs:visitor-jwt:demo', 'token');
  api.me.mockResolvedValue({ user: { id: 'u1', email: 'a@b.test', username: 'Old' } });
  api.mySubmissions.mockResolvedValue({ items: [] }); api.list.mockResolvedValue({ items: [] });
  api.updateMe.mockResolvedValue({ user: { id: 'u1', email: 'a@b.test', username: 'New' } });
  render(<EndUserPortalScreen siteSlug="demo" />);
  const field = await screen.findByLabelText('Pseudo public');
  fireEvent.change(field, { target: { value: ' New ' } });
  fireEvent.click(screen.getByText('Mettre à jour le profil'));
  await waitFor(() => expect(api.updateMe).toHaveBeenCalledWith('demo', 'token', { username: 'New' }));
  expect(await screen.findByText('Profil mis à jour.')).toBeTruthy();
 });
 it('toggles a saved bookmark for an authenticated visitor', async () => {
  sessionStorage.setItem('rs:visitor-jwt:demo', 'token'); api.list.mockResolvedValue({ items: [] }); api.save.mockResolvedValue({});
  render(<BookmarkButtonWidget siteSlug="demo" entityUid="post" docId="p1" slug="post" docTitle="Post" />);
  const button = await screen.findByTestId('bookmark-button-widget');
  fireEvent.click(button);
  await waitFor(() => expect(api.save).toHaveBeenCalledWith('demo', 'token', { entityUid: 'post', documentId: 'p1', slug: 'post', title: 'Post' }));
  expect(await screen.findByText(/✓ Enregistré/)).toBeTruthy();
 });
});
