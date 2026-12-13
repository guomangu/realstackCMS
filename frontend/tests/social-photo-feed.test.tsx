import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactElement<{ href?: string }> }) => React.cloneElement(children, { href }) }));
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
import type { CanvasNode } from '../src/cms/types-canvas';
afterEach(cleanup);
describe('social photo feed', () => {
  it('hides text-only forum entries and keeps an accessible empty state and composer', () => {
    const cards: CanvasNode[] = [{ id: 'card', type: 'ContentCard', props: { presentation: 'social-post', title: 'Un sujet de forum' } }];
    const nodes: CanvasNode[] = [
      { id: 'composer', type: 'ui.form_embed', props: { presentation: 'social-composer', formUid: 'publier-post' } },
      { id: 'timeline', type: 'ui.community_timeline', props: { presentation: 'social-home', entityUid: 'post' }, slots: { items: [{ id: 'query', type: 'VisualQueryList', slots: { itemTemplate: cards } }], itemTemplate: cards } },
    ];
    render(<CanvasRenderer siteSlug="demo" data={[{ id: 'text-only', title: 'Un sujet de forum', body: 'Discussion' }]} nodes={nodes}/>);
    expect(screen.getByRole('button', { name: 'Créer une publication' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Aucune publication photo pour le moment.');
    expect(screen.queryByText('Un sujet de forum')).toBeNull();
  });
  it('stacks social photos vertically and keeps generic query cards horizontal', () => {
    const cards: CanvasNode[] = ['photo-1', 'photo-2'].map((slug, index) => ({ id: slug, type: 'ContentCard', props: { presentation: 'social-post', title: { source: 'loop_item', path: 'title' }, image: { source: 'loop_item', path: 'imageUrl' }, href: `/posts/${slug}` } }));
    const query: CanvasNode = { id: 'query', type: 'VisualQueryList', props: { entityUid: 'post' }, slots: { items: cards } };
    const rows = cards.map((_card, index) => ({ id: `post-${index}`, slug: `photo-${index + 1}`, title: `Photo ${index + 1}`, imageUrl: `/api/v1/media/${index + 1}.jpg` }));
    const timeline: CanvasNode = { id: 'timeline', type: 'ui.community_timeline', props: { presentation: 'social-home' }, slots: { items: [query] } };
    const { unmount } = render(<CanvasRenderer siteSlug="demo" data={rows} nodes={[timeline]}/>);
    expect(screen.getByTestId('social-photo-card-stack').getAttribute('style')).toContain('flex-direction: column');
    unmount();
    render(<CanvasRenderer siteSlug="demo" data={rows} nodes={[query]}/>);
    expect(screen.getByTestId('canvas-card-row').getAttribute('style')).toContain('flex-direction: row');
  });
});
