import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); });
vi.mock('expo-image', () => ({ Image: ({ children }: { children?: React.ReactNode }) => <>{children}</> }));
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactElement }) => React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { href }), useLocalSearchParams: () => ({}) }));
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
import type { CanvasNode } from '../src/cms/types-canvas';
import { PageRenderer } from '../src/cms/renderer/page-renderer';
import type { RenderedPage } from '../src/cms/types-render';
import { API_BASE_URL } from '../src/lib/config';
afterEach(() => cleanup());
describe('Canvas public widgets', () => {

  it('flattens styles on public navigation and resolved content links', () => {
    const rendered: RenderedPage = {
      site: { id: 's1', slug: 'demo', name: 'Demo', domain: null, defaultLocale: 'fr', locales: ['fr'], localeFallback: {}, themeTokens: {}, navigation: [{ label: 'Accueil', path: '/' }], seoDefaults: {}, status: 'published' },
      path: '/', page: null, entity: null, routeParams: {}, views: [], viewsData: {}, cardTemplates: [], seo: {}, etag: 'etag', globalRegions: [],
      resolvedTree: [{ id: 'card', type: 'ContentCard', resolvedProps: { title: 'Article', href: '/articles/article-1' } }],
    };
    render(<PageRenderer rendered={rendered} />);
    const links = screen.getAllByRole('link');
    expect(links.some(link => link.getAttribute('href') === '/s/demo')).toBe(true);
    expect(links.some(link => link.getAttribute('href') === '/s/demo/articles/article-1')).toBe(true);
    for (const link of links) {
      const inlineStyle = link.getAttribute('style') ?? '';
      expect(inlineStyle).not.toMatch(/(?:^|;)\s*0\s*:/);
      expect(inlineStyle.length).toBeGreaterThan(0);
    }
  });

  it('links content cards and renders builtin widget labels', () => {
    const nodes: CanvasNode[] = [
      { id: 'card', type: 'ContentCard', props: { title: { source: 'data', path: 'loop_item.title' }, summary: { source: 'data', path: 'loop_item.excerpt' }, href: { source: 'data', path: 'loop_item.href' } } },
      { id: 'heading', type: 'HeadingText', props: { title: 'Section title' } },
      { id: 'cta', type: 'CtaButton', props: { label: 'Read more', href: '/articles/article-1' } },
      { id: 'badge', type: 'BadgeChip', props: { text: 'Guides' } },
      { id: 'media', type: 'MediaBanner', props: { alt: 'Cover image', image: 'https://cdn.example/cover.png' } },
      { id: 'rich', type: 'RichText', props: { text: 'Rich copy' } },
    ];
    render(<CanvasRenderer nodes={nodes} siteSlug="demo" data={[{ title: 'Article One', excerpt: 'Article summary', href: '/articles/article-1' }]} />);
    expect(screen.getByRole('link', { name: /Article One/ }).getAttribute('href')).toBe('/s/demo/articles/article-1');
    expect(screen.getByText('Article summary')).toBeTruthy();
    for (const text of ['Section title', 'Guides', 'Cover image', 'Rich copy']) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Cover image' }).getAttribute('src')).toBe('https://cdn.example/cover.png');
    const cta = screen.getByRole('link', { name: 'Read more' });
    expect(cta.getAttribute('href')).toBe('/s/demo/articles/article-1');
    expect((cta as HTMLElement).style.minHeight).toBe('44px');
  });

  it('resolves DAM images from Canvas banners and content cards against the API origin', () => {
    const mediaPath = '/api/v1/media/p12-photo.png';
    render(<CanvasRenderer siteSlug="demo" data={[{ title: 'Post photo', image: mediaPath }]} nodes={[
      { id: 'banner', type: 'MediaBanner', props: { image: mediaPath, alt: 'Photo bannière' } },
      { id: 'card', type: 'ContentCard', props: { title: 'Photo card', image: { source: 'loop_item', path: 'image' } } },
    ]} />);

    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(2);
    expect(images.map(image => image.getAttribute('src'))).toEqual([
      `${API_BASE_URL}${mediaPath}`,
      `${API_BASE_URL}${mediaPath}`,
    ]);
  });

  it('renders entity detail canvas content once with an accessible title', () => {
    const rendered = {
      site: { id: 's1', slug: 'demo', name: 'Demo', domain: null, defaultLocale: 'fr', locales: ['fr'], localeFallback: {}, themeTokens: {}, navigation: [], seoDefaults: {}, status: 'published' },
      path: '/posts/photo', page: { pageKind: 'entity_detail', blocks: [] }, entity: { id: 'post1', entityUid: 'post', data: { title: 'Photo post', imageUrl: '/photo.png' } },
      routeParams: {}, views: [], viewsData: {}, cardTemplates: [], seo: {}, etag: 'etag',
      resolvedTree: [{ id: 'title', type: 'ui.heading_text', resolvedProps: { text: 'Photo post' } }, { id: 'image', type: 'ui.media_banner', resolvedProps: { image: '/photo.png', alt: 'Photo post' } }],
    } as unknown as RenderedPage;
    render(<PageRenderer rendered={rendered} />);
    expect(screen.getByRole('heading', { name: /^Photo post$/ })).toBeTruthy();
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });

  it('renders social cards as linked photo-first posts without exposing media URLs', () => {
    render(<CanvasRenderer siteSlug="demo" data={[{ title: 'Balade', author: 'Lina', body: 'Une belle journée.', imageUrl: '/api/v1/media/photo.jpg', slug: 'balade' }]} nodes={[
      { id: 'card', type: 'ContentCard', props: { presentation: 'social-post', title: { source: 'loop_item', path: 'title' }, author: { source: 'loop_item', path: 'author' }, summary: { source: 'loop_item', path: 'body' }, image: { source: 'loop_item', path: 'imageUrl' }, href: '/posts/balade' } },
      { id: 'banner', type: 'ui.media_banner', props: { presentation: 'social-post', image: '/api/v1/media/photo.jpg', alt: 'Photo de balade' } },
    ]} />);
    expect(screen.getByRole('link', { name: /@Lina/ }).getAttribute('href')).toBe('/s/demo/posts/balade');
    expect(screen.getAllByRole('img')).toHaveLength(2);
    expect(screen.queryByText('/api/v1/media/photo.jpg')).toBeNull();
    expect(screen.getByText('Une belle journée.')).toBeTruthy();
  });
});
