import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const createTicket = vi.hoisted(() => vi.fn())
vi.mock('../src/cms/api/cms-tickets-client', () => ({ createPublicTicket: createTicket }))
import { SupportPortalWidget } from '../src/cms/renderer/support-portal-widget'

afterEach(cleanup)
it('submits the public ticket API contract from labeled portal fields', async () => {
  createTicket.mockReset().mockResolvedValue({ id: 'ticket-1' })
  render(<SupportPortalWidget siteSlug="demo" />)
  fireEvent.change(screen.getByPlaceholderText('Email'), { target: { value: 'ada@example.test' } })
  fireEvent.change(screen.getByPlaceholderText('Sujet'), { target: { value: 'Reset my password' } })
  fireEvent.change(screen.getByPlaceholderText('Décrivez votre demande'), { target: { value: 'I cannot sign in.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Créer une demande' }))
  await waitFor(() => expect(createTicket).toHaveBeenCalledWith('demo', { customerEmail: 'ada@example.test', subject: 'Reset my password', body: 'I cannot sign in.' }))
  expect(await screen.findByText('Demande envoyée.')).toBeTruthy()
})
