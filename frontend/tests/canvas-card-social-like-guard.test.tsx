import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';

const social = vi.hoisted(() => ({ postState: vi.fn() }));
vi.mock('@/cms/api/cms-social-interactions-client', () => ({
  cmsSocialInteractions: { postState: social.postState },
  readVisitorJwt: () => null,
  VISITOR_SESSION_CHANGED_EVENT: 'rs:visitor-session-changed',
}));
vi.mock('expo-router', () => ({
  Link: ({ href, children, asChild }: { href: string; children: React.ReactElement; asChild?: boolean }) => asChild
    ? React.cloneElement(children, { href } as React.HTMLAttributes<HTMLElement>)
    : <a href={href}>{children}</a>,
}));

beforeEach(() => { social.postState.mockResolvedValue({ likes: 0, likedByMe: false, commentsCount: 0 }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('social likes on Canvas cards', () => {
  const card = [{ id: 'card', type: 'ContentCard', props: { title: { source: 'data', path: 'title' }, href: { source: 'data', path: 'slug' } } }];

  it('does not request social state for an ordinary article', async () => {
    render(<CanvasRenderer siteSlug="demo" data={[{ id: 'article-1', entityUid: 'article', title: 'Article', slug: 'article-1' }]} nodes={card} />);

    expect((await screen.findByRole('link', { name: 'Article' })).getAttribute('href')).toBe('/s/demo/articles/article-1');
    await waitFor(() => expect(social.postState).not.toHaveBeenCalled());
    expect(screen.queryByRole('link', { name: /Connectez-vous pour aimer/ })).toBeNull();
  });

  it('keeps post state errors visible for a real social post', async () => {
    social.postState.mockRejectedValue(new Error('Publication introuvable.'));
    render(<CanvasRenderer siteSlug="demo" data={[{ id: 'post-1', entityUid: 'post', title: 'Post', slug: 'post-1' }]} nodes={card} />);

    expect((await screen.findByRole('alert')).textContent).toBe('Publication introuvable.');
    expect(social.postState).toHaveBeenCalledWith('demo', 'post', 'post-1', null);
  });
});
