import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const api = vi.hoisted(() => ({ status: 'open', list: vi.fn(), reply: vi.fn(), update: vi.fn() }))
vi.mock('../src/cms/api/cms-tickets-client', () => ({ listAdminTickets: api.list, replyAdminTicket: api.reply, updateAdminTicketStatus: api.update }))
import { TicketsPanel } from '../src/cms/studio/tickets-panel'

const ticket = { id: 'ticket-1', subject: 'Reset my password', email: 'ada@example.test', customerEmail: 'ada@example.test', status: 'open' }
let unhandled: unknown[] = []
const captureUnhandled = (event: PromiseRejectionEvent) => { unhandled.push(event.reason); event.preventDefault() }

beforeEach(() => {
  unhandled = []; window.addEventListener('unhandledrejection', captureUnhandled); api.status = 'open'
  api.list.mockReset().mockImplementation(async () => ({ items: [{ ...ticket, status: api.status }] }))
  api.reply.mockReset().mockResolvedValue({})
  api.update.mockReset().mockImplementation(async (_slug: string, _id: string, status: string) => { api.status = status })
})
afterEach(() => { window.removeEventListener('unhandledrejection', captureUnhandled); cleanup() })
const noUnhandled = async () => { await new Promise((resolve) => setTimeout(resolve, 0)); expect(unhandled).toEqual([]) }

describe('ticket panel feedback', () => {
  it('announces loading politely while tickets are pending', async () => {
    let finish!: (value: { items: typeof ticket[] }) => void
    api.list.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
    render(<TicketsPanel siteSlug="demo" />)
    const loading = screen.getByText('Chargement des tickets…')
    expect(loading.getAttribute('aria-live')).toBe('polite')
    await act(async () => finish({ items: [ticket] }))
    expect(await screen.findByText(/Reset my password · ada@example\.test · open/)).toBeTruthy()
  })
  it('shows a load error and retries successfully', async () => {
    api.list.mockRejectedValueOnce(new Error('Ticket list unavailable')).mockResolvedValueOnce({ items: [ticket] })
    render(<TicketsPanel siteSlug="demo" />)
    expect((await screen.findByRole('alert')).textContent).toContain('Ticket list unavailable')
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByText(/Reset my password · ada@example\.test · open/)).toBeTruthy(); expect(api.list).toHaveBeenCalledTimes(2)
    await noUnhandled()
  })
  it('renders the empty state when no tickets match', async () => {
    api.list.mockResolvedValueOnce({ items: [] }); render(<TicketsPanel siteSlug="demo" />)
    expect(await screen.findByText('Aucun ticket.')).toBeTruthy()
  })
  it('keeps a failed reply draft, disables pending action, then clears and refreshes on success', async () => {
    let rejectReply!: (error: Error) => void
    api.reply.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectReply = reject })).mockResolvedValueOnce({})
    render(<TicketsPanel siteSlug="demo" />)
    const field = await screen.findByRole('textbox', { name: `Réponse au ticket ${ticket.subject}` }) as HTMLInputElement
    fireEvent.change(field, { target: { value: 'I can help with that.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Répondre' }))
    const pending = await screen.findByRole('button', { name: 'Envoi…' })
    expect(pending.hasAttribute('disabled') || pending.getAttribute('aria-disabled') === 'true').toBe(true)
    fireEvent.click(pending); expect(api.reply).toHaveBeenCalledOnce()
    await act(async () => rejectReply(new Error('Reply denied')))
    expect((await screen.findByRole('alert')).textContent).toContain('Reply denied')
    expect(field.value).toBe('I can help with that.')
    fireEvent.click(screen.getByRole('button', { name: 'Répondre' }))
    await waitFor(() => expect(api.reply).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(field.value).toBe(''))
    expect(screen.getByText('Réponse envoyée.')).toBeTruthy(); expect(api.list).toHaveBeenCalledTimes(2)
    await noUnhandled()
  })
  it('shows status errors and reflects a successful retry after refresh', async () => {
    let rejectStatus!: (error: Error) => void
    api.update.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectStatus = reject }))
      .mockImplementationOnce(async (_slug: string, _id: string, status: string) => { api.status = status })
    render(<TicketsPanel siteSlug="demo" />); await screen.findByText(/Reset my password · ada@example\.test · open/)
    fireEvent.click(screen.getByRole('button', { name: 'resolved' }))
    const pending = await screen.findAllByRole('button', { name: 'Mise à jour…' })
    expect(pending).toHaveLength(4)
    expect(pending.every((button) => button.hasAttribute('disabled') || button.getAttribute('aria-disabled') === 'true')).toBe(true)
    await act(async () => rejectStatus(new Error('Status update denied')))
    expect((await screen.findByRole('alert')).textContent).toContain('Status update denied')
    fireEvent.click(screen.getByRole('button', { name: 'resolved' }))
    expect(await screen.findByText('Statut mis à jour : resolved.')).toBeTruthy()
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2))
    expect(screen.getByText(/Reset my password · ada@example.test · resolved/)).toBeTruthy()
    await noUnhandled()
  })
})
