import React, { type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, renderHook } from '@testing-library/react'
import { useCmsQuery } from '../src/cms/hooks/use-cms-query'
import { wcagContrastRatio } from '../src/cms/studio/theme/theme-live-preview-card'
import { evalFormCondition } from '../src/cms/studio/forms/form-runtime-logic'
import { BreadcrumbsWidget } from '../src/cms/renderer/breadcrumbs-widget'
import { RecursiveCard } from '../src/cms/renderer/recursive-card'
import { NotificationInboxDrawer } from '../src/cms/studio/notification-inbox-drawer'

const inbox = vi.hoisted(() => ({ load: vi.fn().mockResolvedValue({ items: [] }) }))
vi.mock('../src/cms/api/cms-authoring-pro-client', () => ({ cmsAuthoringPro: { inbox: inbox.load, markRead: vi.fn(), markAllRead: vi.fn() } }))
vi.mock('@/cms/renderer/site-vars-context', () => ({ interpolateVars: (value: string) => value }))
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }))
vi.mock('expo-image', () => ({ Image: () => null }))
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a>, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))
afterEach(() => { cleanup(); vi.clearAllMocks() })

describe('holistic UI regressions', () => {
  it('covers loading, success, empty and error query states', async () => {
    const hook = renderHook(() => useCmsQuery(() => new Promise<{ items: string[] }>(() => {}), `audit:${crypto.randomUUID()}`))
    expect(hook.result.current.loading).toBe(true)
    hook.unmount()
    const success = renderHook(() => useCmsQuery(() => Promise.resolve({ items: ['ready'] }), `audit:${crypto.randomUUID()}`))
    await waitFor(() => expect(success.result.current.loading).toBe(false)); expect(success.result.current.data).toEqual({ items: ['ready'] }); success.unmount()
    const empty = renderHook(() => useCmsQuery(() => Promise.resolve({ items: [] as string[] }), `audit:${crypto.randomUUID()}`))
    await waitFor(() => expect(empty.result.current.loading).toBe(false)); expect(empty.result.current.data).toEqual({ items: [] }); empty.unmount()
    const failed = renderHook(() => useCmsQuery(() => Promise.reject(new Error('offline')), `audit:${crypto.randomUUID()}`))
    await waitFor(() => expect(failed.result.current.error).toBe('offline')); expect(failed.result.current.data).toBeNull()
  })
  it('checks contrast, clickable terms, nested cards and form branching', () => {
    expect(wcagContrastRatio('#000000', '#ffffff')).toBeCloseTo(21)
    expect(evalFormCondition({ field: 'type', op: 'eq', value: 'pro' }, { type: 'pro' })).toBe(true)
    render(<BreadcrumbsWidget siteSlug="demo" path="/s/demo/docs/guide" />)
    expect(screen.getByRole('link', { name: 'docs' }).getAttribute('href')).toBe('/s/demo/docs')
    const doc = { id: 'd1', documentId: 'd1', entityUid: 'article', slug: 'nested', locale: 'fr', status: 'published', data: { title: 'Nested' }, relations: {}, computed: {}, version: 1, publishedAt: null, createdAt: '', updatedAt: '' } as never
    const template = { id: 't1', uid: 'card', name: 'Card', entityUid: 'article', defaultDepth: 1, layoutVariant: 'default', slots: { header: [{ id: 'f', kind: 'field', path: 'title', widget: 'text' }] } } as never
    render(<RecursiveCard doc={doc} template={template} templatesByUid={new Map([['card', template]])} />)
    expect(screen.getByText('Nested')).toBeTruthy()
  })
  it('opens the notification inbox', async () => {
    render(<NotificationInboxDrawer siteSlug="demo" visible onClose={vi.fn()} />)
    expect(screen.getByText('Boîte de réception')).toBeTruthy()
    await waitFor(() => expect(inbox.load).toHaveBeenCalledWith('demo'))
  })
})
