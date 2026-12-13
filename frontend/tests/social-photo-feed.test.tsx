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
});
