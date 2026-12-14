import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const api = vi.hoisted(() => ({ list: vi.fn(), usage: vi.fn(), create: vi.fn(), quota: vi.fn(), revoke: vi.fn() }))
vi.mock('../src/cms/api/cms-apikeys-client', () => ({ listAdminApiKeys: api.list, getAdminApiKeyUsage: api.usage, createAdminApiKey: api.create, setAdminApiKeyQuota: api.quota, revokeAdminApiKey: api.revoke }))
import { ApiKeysPanel } from '../src/cms/studio/apikeys-panel'

const key = { id: 'key-1', name: 'Reporting', prefix: 'rsk_abcd', revoked: false }
let keys = [key], quotaPerMinute: number | null = 80, unhandled: unknown[] = []
const captureUnhandled = (event: PromiseRejectionEvent) => { unhandled.push(event.reason); event.preventDefault() }
const noUnhandled = async () => { await new Promise(resolve => setTimeout(resolve, 0)); expect(unhandled).toEqual([]) }
function defaults() {
  keys = [key]; quotaPerMinute = 80
  api.list.mockImplementation(async () => ({ items: keys.map(item => ({ ...item })) }))
  api.usage.mockImplementation(async (_site: string, id: string) => ({ id, usage: { [`api-key:${id}`]: 17 }, quota: quotaPerMinute, periodMonth: '2026-12' }))
  api.create.mockResolvedValue({ key, secret: 'rsk_abcd-once' })
  api.quota.mockImplementation(async (_site: string, _id: string, value: number | null) => { quotaPerMinute = value; return {} })
  api.revoke.mockImplementation(async (_site: string, id: string) => { keys = keys.map(item => item.id === id ? { ...item, revoked: true } : item); return { revoked: true } })
}
beforeEach(() => { unhandled = []; window.addEventListener('unhandledrejection', captureUnhandled); vi.clearAllMocks(); defaults() })
afterEach(() => { window.removeEventListener('unhandledrejection', captureUnhandled); cleanup() })

describe('API key mutations', () => {
  it('reports create failures without exposing a secret', async () => {
    api.create.mockRejectedValueOnce(new Error('Create denied'))
    render(<ApiKeysPanel siteSlug="demo" />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Nom de la clé API' }), { target: { value: 'Denied' } })
    fireEvent.click(screen.getByRole('button', { name: 'Créer une clé' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Create denied')
    expect(screen.queryByText(/Secret disponible une seule fois/)).toBeNull()
    await noUnhandled()
  })

  it('saves quota once while pending, reflects the new limit, and reports failures', async () => {
    let finish!: () => void
    api.quota.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve }))
    render(<ApiKeysPanel siteSlug="demo" />)
    await screen.findByText('Reporting · rsk_abcd')
    fireEvent.change(screen.getByRole('textbox', { name: 'Quota par minute Reporting' }), { target: { value: '120' } })
    const save = screen.getByRole('button', { name: 'Enregistrer le quota' })
    fireEvent.click(save); fireEvent.click(save)
    const pending = await screen.findByRole('button', { name: 'Enregistrement…' })
    expect(pending.hasAttribute('disabled') || pending.getAttribute('aria-disabled') === 'true').toBe(true)
    expect(api.quota).toHaveBeenCalledTimes(1)
    await act(async () => { quotaPerMinute = 120; finish() })
    expect(await screen.findByText('Quota mis à jour pour Reporting.')).toBeTruthy()
    expect(await screen.findByText('Quota par minute : 120 requêtes/min')).toBeTruthy()
    api.quota.mockRejectedValueOnce(new Error('Quota denied'))
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le quota' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Quota denied')
    expect(screen.getByText('Reporting · rsk_abcd')).toBeTruthy()
    await noUnhandled()
  })

  it('retains a failed revoke, then archives the key without active actions', async () => {
    let reject!: (error: Error) => void
    api.revoke.mockImplementationOnce(() => new Promise((_resolve, rejectPromise) => { reject = rejectPromise }))
    render(<ApiKeysPanel siteSlug="demo" />)
    await screen.findByText('Reporting · rsk_abcd')
    const revoke = screen.getByRole('button', { name: 'Révoquer la clé' })
    fireEvent.click(revoke); fireEvent.click(revoke)
    const pending = await screen.findByRole('button', { name: 'Révocation…' })
    expect(pending.hasAttribute('disabled') || pending.getAttribute('aria-disabled') === 'true').toBe(true)
    expect(api.revoke).toHaveBeenCalledTimes(1)
    await act(async () => reject(new Error('Revoke denied')))
    expect((await screen.findByRole('alert')).textContent).toContain('Revoke denied')
    expect(screen.getByText('Reporting · rsk_abcd')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Révoquer la clé' }))
    expect(await screen.findByText('Clé API révoquée.')).toBeTruthy()
    expect(await screen.findByText('Reporting · rsk_abcd · Révoquée')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Révoquer la clé' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Enregistrer le quota' })).toBeNull()
    await waitFor(() => expect(screen.queryByText('Clés actives')).toBeNull())
    expect(screen.getByText('Aucune clé active.')).toBeTruthy()
    await noUnhandled()
  })
})
