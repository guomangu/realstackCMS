import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const social = vi.hoisted(() => ({ jwt: 'visitor-jwt' as string | null, feed: vi.fn() }));
vi.mock('react-native', () => ({
  View: ({ children, testID }: { children: React.ReactNode; testID?: string }) => <div data-testid={testID}>{children}</div>,
  Pressable: ({ children, onPress, testID, accessibilityState }: { children: React.ReactNode; onPress?: () => void; testID?: string; accessibilityState?: { selected?: boolean } }) => <button data-testid={testID} aria-selected={accessibilityState?.selected} onClick={onPress}>{children}</button>,
}));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: ({ children }: { children: React.ReactNode }) => <button>{children}</button> }));
vi.mock('@/cms/studio/choice-row', () => ({ ChoiceRow: () => null }));
vi.mock('../src/cms/renderer/canvas-widgets', () => ({ renderCanvasWidget: ({ node, data }: { node: { type: string; props?: Record<string, unknown>; resolvedProps?: Record<string, unknown> }; data: Record<string, unknown>[] }) => {
  const raw = node.resolvedProps?.title ?? node.props?.title, title = typeof raw === 'object' && raw !== null ? String(data[0]?.title ?? '') : String(raw ?? '');
  return node.type === 'ContentCard' ? <a href={String(data[0]?.url ?? '')}>{title}</a> : null;
} }));
vi.mock('expo-router', () => ({ Link: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock('@/components/themed-text', () => ({ ThemedText: ({ children, accessibilityRole }: { children: React.ReactNode; accessibilityRole?: string }) => <span role={accessibilityRole}>{children}</span> }));
vi.mock('@/cms/api/cms-social-interactions-client', () => ({
  cmsSocialInteractions: { followingFeed: social.feed }, readVisitorJwt: () => social.jwt,
  VISITOR_SESSION_CHANGED_EVENT: 'rs:visitor-session-changed',
}));
import { CommunityTimelineWidget } from '../src/cms/renderer/community-timeline-widget';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';

afterEach(() => { cleanup(); social.feed.mockReset(); social.jwt = 'visitor-jwt'; window.sessionStorage.clear(); });
const renderRows = (rows: Record<string, unknown>[]) => <div>{rows.map(row => <article key={String(row.id)}>{String(row.title)}</article>)}</div>;
const mount = () => render(<CommunityTimelineWidget siteSlug="photo" entityUid="post" general={<p>Posts récents</p>} renderRows={renderRows} />);

describe('community timeline following mode', () => {
  it('keeps Pour vous and loads followed posts after selecting Abonnements', async () => {
    social.feed.mockResolvedValue({ items: [{ id: 'one', entityUid: 'post', slug: 'one', createdAt: '2026-01-02T00:00:00Z', data: { title: 'Post suivi', author: 'alice' } }] });
    const first = mount(); expect(screen.getByText('Posts récents')).toBeTruthy();
    fireEvent.click(screen.getByTestId('social-feed-mode-following'));
    expect(await screen.findByText('Post suivi')).toBeTruthy();
    expect(social.feed).toHaveBeenCalledWith('photo', 'post', 'visitor-jwt', expect.any(AbortSignal));
    first.unmount(); const second = mount(); expect(screen.getByTestId('social-feed-mode-following').getAttribute('aria-selected')).toBe('true');
    expect(await screen.findByText('Post suivi')).toBeTruthy(); expect(social.feed).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByTestId('social-feed-mode-for-you'));
    expect(screen.getByText('Posts récents')).toBeTruthy();
    second.unmount();
  });
  it('explains login and expired-session states and renders an empty feed', async () => {
    social.jwt = null; const anonymous = mount(); fireEvent.click(screen.getByTestId('social-feed-mode-following'));
    expect(screen.getByRole('link', { name: /Connectez-vous pour voir/ }).getAttribute('href')).toBe('/s/photo/compte');
    anonymous.unmount(); social.jwt = 'visitor-jwt'; social.feed.mockRejectedValueOnce({ status: 401 }); const expired = mount();
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('session visiteur a expiré'));
    expired.unmount(); social.feed.mockResolvedValueOnce({ items: [] }); mount();
    await waitFor(() => expect(screen.getByText('Aucune publication des comptes suivis.')).toBeTruthy());
  });
  it('renders Following from itemTemplate instead of pre-resolved Pour vous cards', async () => {
    social.feed.mockResolvedValue({ items: [{ id: 'api', entityUid: 'post', slug: 'api-post', createdAt: '2026-01-03T00:00:00Z', data: { title: 'Post Abonnements' } }] });
    render(<CanvasRenderer siteSlug="photo" nodes={[{ id: 'timeline', type: 'ui.community_timeline', props: { entityUid: 'post' }, slots: {
      items: [{ id: 'query', type: 'VisualQueryList', slots: { items: [{ id: 'fixed', type: 'ContentCard', resolvedProps: { title: 'Carte Pour vous' } }] } }],
      itemTemplate: [{ id: 'template', type: 'ContentCard', props: { title: { source: 'loop_item', path: 'title' } } }],
    } }]} />);
    expect(screen.getByText('Carte Pour vous')).toBeTruthy(); fireEvent.click(screen.getByTestId('social-feed-mode-following'));
    expect(await screen.findByText('Post Abonnements')).toBeTruthy();
    expect(screen.queryByText('Carte Pour vous')).toBeNull();
  });
});
