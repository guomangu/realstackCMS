import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';

const social = vi.hoisted(() => ({ postState: vi.fn() }));
vi.mock('@/cms/api/cms-social-interactions-client', () => ({
  cmsSocialInteractions: { postState: social.postState },
  readVisitorJwt: (siteSlug?: string) => siteSlug ? sessionStorage.getItem(`rs:visitor-jwt:${siteSlug}`) : null,
  VISITOR_SESSION_CHANGED_EVENT: 'rs:visitor-session-changed',
}));
vi.mock('expo-router', () => ({
  Link: ({ href, children, asChild }: { href: string; children: React.ReactElement; asChild?: boolean }) => asChild
    ? React.cloneElement(children, { href } as React.HTMLAttributes<HTMLElement>)
    : <a href={href}>{children}</a>,
}));

beforeEach(() => {
  sessionStorage.clear();
  sessionStorage.setItem('rs:visitor-jwt:demo', 'visitor-token');
  social.postState.mockImplementation(async (_site: string, _entity: string, id: string) => ({ likes: id === 'post-2' ? 4 : 2, likedByMe: false, commentsCount: 0 }));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); sessionStorage.clear(); });

describe('persistent likes on Canvas content cards', () => {
  it('hydrates a saved recipe card from its document identity and keeps the button outside the card link', async () => {
    render(<CanvasRenderer siteSlug="demo" data={[{ id: 'post-1', entityUid: 'post', title: 'Post one', slug: 'post-one', likes: 1 }]} nodes={[
      { id: 'card', type: 'ContentCard', props: { title: { source: 'loop_item', path: 'title' }, href: { source: 'loop_item', path: 'slug' } } },
    ]} />);

    const button = await screen.findByTestId('social-like-post-post-1');
    expect(button.textContent).toContain("J'aime (2)");
    expect(social.postState).toHaveBeenCalledWith('demo', 'post', 'post-1', 'visitor-token');
    const cardLink = screen.getByRole('link', { name: 'Post one' });
    expect(cardLink.contains(button)).toBe(false);
  });

  it('shows the hydrated count and a visitor sign-in link when logged out', async () => {
    sessionStorage.removeItem('rs:visitor-jwt:demo');
    render(<CanvasRenderer siteSlug="demo" data={[{ id: 'post-1', entityUid: 'post', title: 'Post one', slug: 'post-one', likes: 1 }]} nodes={[
      { id: 'card', type: 'ContentCard', props: { title: { source: 'loop_item', path: 'title' }, href: { source: 'loop_item', path: 'slug' } } },
    ]} />);

    expect(await screen.findByRole('link', { name: /Connectez-vous pour aimer \(2\)/ })).toBeTruthy();
    expect(social.postState).toHaveBeenCalledWith('demo', 'post', 'post-1', null);
  });

  it('hydrates each resolved card from its matching feed row', async () => {
    render(<CanvasRenderer siteSlug="demo" data={[
      { id: 'post-1', entityUid: 'post', title: 'Post one', slug: 'post-one', likes: 1 },
      { id: 'post-2', entityUid: 'post', title: 'Post two', slug: 'post-two', likes: 3 },
    ]} nodes={[{
      id: 'query', type: 'VisualQueryList', props: { entityUid: 'post' }, slots: { items: [
        { id: 'card-1', type: 'ContentCard', resolvedProps: { title: 'Post one', href: '/posts/post-one' } },
        { id: 'card-2', type: 'ContentCard', resolvedProps: { title: 'Post two', href: '/posts/post-two' } },
      ] },
    }]} />);

    await screen.findByTestId('social-like-post-post-1');
    await screen.findByTestId('social-like-post-post-2');
    await waitFor(() => {
      expect(social.postState).toHaveBeenCalledWith('demo', 'post', 'post-1', 'visitor-token');
      expect(social.postState).toHaveBeenCalledWith('demo', 'post', 'post-2', 'visitor-token');
    });
  });

  it('does not duplicate the persistent bar when the saved item template already includes one', async () => {
    render(<CanvasRenderer siteSlug="demo" nodes={[{
      id: 'query', type: 'VisualQueryList', props: { entityUid: 'post' }, loopItems: [
        { id: 'post-1', entityUid: 'post', title: 'Post one', slug: 'post-one', likes: 1 },
      ], slots: { itemTemplate: [
        { id: 'card', type: 'ContentCard', props: { title: { source: 'loop_item', path: 'title' }, href: { source: 'loop_item', path: 'slug' } } },
        { id: 'likes', type: 'ui.reaction_bar', props: { entityUid: 'post', docId: { source: 'loop_item', path: 'id' } } },
      ] },
    }]} />);

    await screen.findByTestId('social-like-post-post-1');
    expect(screen.getAllByTestId('social-like-post-post-1')).toHaveLength(1);
  });

  it('does not show a like control for a card without an entity and document id', () => {
    render(<CanvasRenderer siteSlug="demo" data={[{ title: 'Static card', slug: 'static-card' }]} nodes={[{ id: 'card', type: 'ContentCard', props: { title: 'Static card', href: '/static-card' } }]} />);
    expect(screen.queryByTestId(/^social-like-/)).toBeNull();
    expect(social.postState).not.toHaveBeenCalled();
  });
});
