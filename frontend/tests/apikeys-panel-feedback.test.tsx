import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const api = vi.hoisted(() => ({ list: vi.fn(), usage: vi.fn(), create: vi.fn(), quota: vi.fn(), revoke: vi.fn() }))
vi.mock('../src/cms/api/cms-apikeys-client', () => ({
  listAdminApiKeys: api.list, getAdminApiKeyUsage: api.usage, createAdminApiKey: api.create,
  setAdminApiKeyQuota: api.quota, revokeAdminApiKey: api.revoke,
}))
import { ApiKeysPanel } from '../src/cms/studio/apikeys-panel'

const first = { id: 'key-1', name: 'Reporting', prefix: 'rsk_abcd', revoked: false }
const second = { id: 'key-2', name: 'Imports', prefix: 'rsk_efgh', revoked: false }
let keys = [first]
let usageCount = 17
let quotaPerMinute: number | null = 80
let unhandled: unknown[] = []
const captureUnhandled = (event: PromiseRejectionEvent) => { unhandled.push(event.reason); event.preventDefault() }

function noUnhandled() {
  return new Promise<void>(resolve => setTimeout(resolve, 0)).then(() => expect(unhandled).toEqual([]))
}
function defaults() {
  keys = [first]; usageCount = 17; quotaPerMinute = 80
  api.list.mockImplementation(async () => ({ items: keys.map(key => ({ ...key })) }))
  api.usage.mockImplementation(async (_site: string, id: string) => ({ id, usage: { [`api-key:${id}`]: usageCount }, quota: quotaPerMinute, periodMonth: '2026-12' }))
  api.create.mockImplementation(async () => { keys = [second, ...keys]; return { key: second, secret: 'rsk_efgh-once' } })
  api.quota.mockImplementation(async (_site: string, _id: string, value: number | null) => { quotaPerMinute = value; return {} })
  api.revoke.mockImplementation(async (_site: string, id: string) => { keys = keys.map(key => key.id === id ? { ...key, revoked: true } : key); return { revoked: true } })
}
beforeEach(() => { unhandled = []; window.addEventListener('unhandledrejection', captureUnhandled); vi.clearAllMocks(); defaults() })
afterEach(() => { window.removeEventListener('unhandledrejection', captureUnhandled); cleanup() })

describe('API keys panel feedback', () => {
  it('announces loading and separates normalized prefix, monthly usage and per-minute quota', async () => {
    let finish!: (value: { items: typeof first[] }) => void
    api.list.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    render(<ApiKeysPanel siteSlug="demo" />)
    expect(screen.getByText('Chargement des clés API…').getAttribute('aria-live')).toBe('polite')
    await waitFor(() => expect(api.list).toHaveBeenCalledOnce())
    await act(async () => finish({ items: [first] }))
    expect(await screen.findByText('Reporting · rsk_abcd')).toBeTruthy()
    expect(screen.getByText('Utilisation mensuelle (2026-12) : 17 requêtes')).toBeTruthy()
    expect(screen.getByText('Quota par minute : 80 requêtes/min')).toBeTruthy()
  })

  it('shows a list error and retries successfully', async () => {
    api.list.mockRejectedValueOnce(new Error('List unavailable'))
    render(<ApiKeysPanel siteSlug="demo" />)
    expect((await screen.findByRole('alert')).textContent).toContain('List unavailable')
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByText('Reporting · rsk_abcd')).toBeTruthy()
    expect(api.list).toHaveBeenCalledTimes(2)
    await noUnhandled()
  })

  it('keeps keys visible when only usage fails and renders the empty state', async () => {
    api.usage.mockRejectedValueOnce(new Error('Usage unavailable'))
    render(<ApiKeysPanel siteSlug="demo" />)
    expect((await screen.findByRole('alert')).textContent).toContain('Certaines données d’usage')
    expect(screen.getByText('Reporting · rsk_abcd')).toBeTruthy()
    expect(await screen.findByText(/Indisponible/)).toBeTruthy()
    cleanup(); api.list.mockResolvedValueOnce({ items: [] })
    render(<ApiKeysPanel siteSlug="demo" />)
    expect(await screen.findByText('Aucune clé API.')).toBeTruthy()
    await noUnhandled()
  })

  it('creates once, exposes the secret once, and can hide it', async () => {
    let finish!: (value: { key: typeof second; secret: string }) => void
    api.create.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    render(<ApiKeysPanel siteSlug="demo" />)
    await screen.findByText('Reporting · rsk_abcd')
    fireEvent.change(screen.getByRole('textbox', { name: 'Nom de la clé API' }), { target: { value: 'Imports' } })
    const create = screen.getByRole('button', { name: 'Créer une clé' })
    fireEvent.click(create); fireEvent.click(create)
    const pending = await screen.findByRole('button', { name: 'Création…' })
    expect(pending.hasAttribute('disabled') || pending.getAttribute('aria-disabled') === 'true').toBe(true)
    expect(api.create).toHaveBeenCalledTimes(1)
    await act(async () => { keys = [second, ...keys]; finish({ key: second, secret: 'rsk_efgh-once' }) })
    expect(await screen.findByText('Clé API créée.')).toBeTruthy()
    expect(screen.getByText('Secret disponible une seule fois : rsk_efgh-once')).toBeTruthy()
    expect(screen.getByText('Imports · rsk_efgh')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Masquer le secret' }))
    expect(screen.queryByText('Secret disponible une seule fois : rsk_efgh-once')).toBeNull()
    await noUnhandled()
  })

})
