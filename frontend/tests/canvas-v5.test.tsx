import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); });
vi.mock('expo-image', () => ({ Image: () => null }));
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactElement }) => React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { href }), useRouter: () => ({ push: vi.fn() }) }));
import { PageRenderer } from '../src/cms/renderer/page-renderer';
import type { RenderedPage } from '../src/cms/types-render';
afterEach(() => cleanup());
describe('public page breadcrumbs and entity details', () => {
  it('renders flattened clickable breadcrumbs and falls back to a full entity card', () => {
    const rendered: RenderedPage = {
      site: { id: 'site-1', slug: 'demo', name: 'Demo', domain: null, defaultLocale: 'fr', locales: ['fr'], localeFallback: {}, themeTokens: {}, navigation: [], seoDefaults: {}, status: 'published' },
      path: '/articles/article-1', page: { id: 'page-1', slug: 'article-detail', path: '/articles/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', blocks: [], seo: {}, status: 'published', locale: 'fr' },
      entity: { id: 'doc-1', documentId: 'doc-1', entityUid: 'article', slug: 'article-1', locale: 'fr', status: 'published', data: { title: 'Actualités', excerpt: 'Découvrez notre sélection', content: 'Full article body' }, relations: {}, computed: {}, version: 1, publishedAt: null, createdAt: '', updatedAt: '' },
      routeParams: {}, views: [], viewsData: {}, cardTemplates: [{ id: 'tpl-1', uid: 'article-card', name: 'Article', entityUid: 'article', defaultDepth: 1, layoutVariant: 'default', slots: { body: [{ id: 'content', kind: 'field', path: 'content', widget: 'paragraph' }] } }],
      seo: {}, etag: 'etag', globalRegions: [], breadcrumbs: [{ label: 'Accueil', href: '/' }, { label: 'Articles', href: '/articles' }],
    };
    render(<PageRenderer rendered={rendered} />);
    const navigation = within(screen.getByRole('navigation', { name: 'Fil d’Ariane' }));
    expect(navigation.getByRole('link', { name: 'Accueil' }).getAttribute('href')).toBe('/s/demo');
    const breadcrumb = navigation.getByRole('link', { name: 'Articles' });
    expect(breadcrumb.getAttribute('href')).toBe('/s/demo/articles');
    expect(breadcrumb.getAttribute('style')).not.toMatch(/(?:^|;)\s*0\s*:/);
    expect(screen.getByText('Full article body')).toBeTruthy();
    cleanup(); render(<PageRenderer rendered={{ ...rendered, cardTemplates: [{ ...rendered.cardTemplates[0], slots: {} }] }} />);
    expect(screen.getByText('Actualités')).toBeTruthy(); expect(screen.getByText('Découvrez notre sélection')).toBeTruthy();
  });
});
