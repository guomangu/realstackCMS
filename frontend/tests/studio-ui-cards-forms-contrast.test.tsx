import React, { type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { wcagContrastRatio } from '../src/cms/studio/theme/theme-live-preview-card'
import { BreadcrumbsWidget } from '../src/cms/renderer/breadcrumbs-widget'
import { RecursiveCard } from '../src/cms/renderer/recursive-card'
import { evalFormCondition } from '../src/cms/studio/forms/form-runtime-logic'
import { NotificationInboxDrawer } from '../src/cms/studio/notification-inbox-drawer'
import { cmsAuthoringPro } from '../src/cms/api/cms-authoring-pro-client'

vi.mock('../src/cms/api/cms-authoring-pro-client', () => ({ cmsAuthoringPro: { inbox: vi.fn().mockResolvedValue({ items: [{ id: 'n1', title: 'Review required' }] }), markRead: vi.fn(), markAllRead: vi.fn() } }))
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a>, useRouter: () => ({ push: vi.fn() }) }))
vi.mock('expo-image', () => ({ Image: () => null }))
vi.mock('../src/cms/renderer/site-vars-context', () => ({ interpolateVars: (value: string) => value }))
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }))
afterEach(cleanup)

describe('Studio UI accessibility and controls', () => {
  it('checks AA contrast and clickable cumulative breadcrumb terms', () => {
    expect(wcagContrastRatio('#000000', '#ffffff')).toBeCloseTo(21)
    render(<BreadcrumbsWidget siteSlug="demo" path="/s/demo/articles/guide" />)
    expect(screen.getByTestId('breadcrumbs-bar').getAttribute('aria-label')).toBe('Fil d’Ariane')
    expect(screen.getByRole('link', { name: 'articles' }).getAttribute('href')).toBe('/s/demo/articles')
  })
  it('renders nested cards and evaluates conditional form fields', () => {
    expect(evalFormCondition({ field: 'kind', op: 'eq', value: 'business' }, { kind: 'business' })).toBe(true)
    const doc = { id: 'd1', documentId: 'd1', entityUid: 'article', slug: 'nested', locale: 'fr', status: 'published', data: { title: 'Nested card' }, relations: {}, computed: {}, version: 1, publishedAt: null, createdAt: '', updatedAt: '' } as never
    const template = { id: 't1', uid: 'article-card', name: 'Article', entityUid: 'article', defaultDepth: 1, layoutVariant: 'default', slots: { header: [{ id: 'f1', kind: 'field', path: 'title', widget: 'text' }] } } as never
    render(<RecursiveCard doc={doc} template={template} templatesByUid={new Map([['article-card', template]])} />)
    expect(screen.getByText('Nested card')).toBeTruthy()
  })
  it('opens the notification inbox drawer and loads its messages', async () => {
    render(<NotificationInboxDrawer siteSlug="demo" visible onClose={vi.fn()} />)
    expect(screen.getByText('Boîte de réception')).toBeTruthy()
    await waitFor(() => expect(cmsAuthoringPro.inbox).toHaveBeenCalledWith('demo'))
  })
})
