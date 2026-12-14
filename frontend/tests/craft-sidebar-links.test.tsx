import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({ entities: vi.fn(), views: vi.fn(), sites: vi.fn(), push: vi.fn(), replace: vi.fn(), pathname: vi.fn(() => '/studio/demo/entities') }));
vi.mock('expo-router', () => ({ Link: ({ href, asChild, children, onPress }: { href: string; asChild?: boolean; children: React.ReactElement; onPress?: () => void }) => asChild ? React.cloneElement(children, { href, onPress } as never) : <a href={href}>{children}</a>, useRouter: () => ({ push: api.push, replace: api.replace }), usePathname: () => api.pathname() }));
vi.mock('@/cms/api/cms-admin-client', () => ({ cmsAdmin: { listEntityTypes: api.entities, listSites: api.sites } }));
vi.mock('@/cms/api/cms-craft-client', () => ({ cmsCraft: { listViews: api.views } }));
vi.mock('@/cms/api/cms-auth-client', () => ({ cmsAuth: { me: vi.fn().mockResolvedValue({ user: null }) } }));
vi.mock('@/cms/api/cms-headless-collab-client', () => ({ cmsHeadlessCollab: { unreadMentions: vi.fn().mockResolvedValue({ items: [] }) } }));
vi.mock('@/cms/api/cms-task-runner-client', () => ({ listAdminTasks: vi.fn().mockResolvedValue({ items: [] }) }));
import { CraftSidebar } from '../src/cms/studio/craft-sidebar';

afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe('Craft sidebar links', () => {
  it('marks the active navigation link as the current page', async () => {
    api.entities.mockResolvedValue({ items: [] }); api.views.mockResolvedValue({ items: [] }); api.sites.mockResolvedValue({ items: [] });
    render(<CraftSidebar slug="demo" />); fireEvent.click(screen.getByRole('button', { name: 'Toggle Studio navigation' }));
    const active = await screen.findByRole('link', { name: 'Types de contenu' });
    expect(active.getAttribute('aria-current')).toBe('page');
  });
  it('marks the dashboard current for its route', async () => {
    api.pathname.mockReturnValue('/studio/demo/dashboard');
    api.entities.mockResolvedValue({ items: [] }); api.views.mockResolvedValue({ items: [] }); api.sites.mockResolvedValue({ items: [] });
    render(<CraftSidebar slug="demo" />); fireEvent.click(screen.getByRole('button', { name: 'Toggle Studio navigation' }));
    expect((await screen.findByRole('link', { name: 'Tableau de bord' })).getAttribute('aria-current')).toBe('page');
  });
  it('marks utilities current for its route', async () => {
    api.pathname.mockReturnValue('/studio/demo/utilities');
    api.entities.mockResolvedValue({ items: [] }); api.views.mockResolvedValue({ items: [] }); api.sites.mockResolvedValue({ items: [] });
    render(<CraftSidebar slug="demo" />); fireEvent.click(screen.getByRole('button', { name: 'Toggle Studio navigation' }));
    expect((await screen.findByRole('link', { name: 'Utilitaires' })).getAttribute('aria-current')).toBe('page');
  });
  it('renders expanded state for sidebar disclosure controls', () => {
    render(<CraftSidebar slug="demo" />);
    const mobileNav = screen.getByRole('button', { name: 'Toggle Studio navigation' });
    expect(mobileNav.getAttribute('aria-expanded')).toBe('false'); fireEvent.click(mobileNav);
    expect(mobileNav.getAttribute('aria-expanded')).toBe('true');
    const rail = screen.getByRole('button', { name: 'Toggle sidebar width' });
    expect(rail.getAttribute('aria-expanded')).toBe('true'); fireEvent.click(rail);
    expect(rail.getAttribute('aria-expanded')).toBe('false');
    const group = screen.getByRole('button', { name: 'Entrées' });
    expect(group.getAttribute('aria-expanded')).toBe('true'); fireEvent.click(group);
    expect(group.getAttribute('aria-expanded')).toBe('false');
    const user = screen.getByRole('button', { name: 'User menu' });
    expect(user.getAttribute('aria-expanded')).toBe('false'); fireEvent.click(user);
    expect(user.getAttribute('aria-expanded')).toBe('true');
  });
  it('exposes an entity href while preserving its exact accessible name', async () => {
    api.entities.mockResolvedValue({ items: [{ uid: 'article', displayName: 'Articles' }] });
    api.views.mockResolvedValue({ items: [] }); api.sites.mockResolvedValue({ items: [] });
    render(<CraftSidebar slug="demo" />);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Studio navigation' }));
    await waitFor(() => expect(api.entities).toHaveBeenCalledWith('demo'));
    expect(await screen.findByText('Articles')).toBeTruthy();
    const link = await screen.findByRole('link', { name: 'Articles' });
    expect(link.getAttribute('href')).toBe('/studio/demo/content/article');
    expect(api.push).not.toHaveBeenCalled();
  });
  it('exposes saved views as buttons and opens the selected view', async () => {
    api.entities.mockResolvedValue({ items: [] }); api.views.mockResolvedValue({ items: [{ id: 'view-1', name: 'Liste de article' }] }); api.sites.mockResolvedValue({ items: [] });
    render(<CraftSidebar slug="demo" />); fireEvent.click(screen.getByRole('button', { name: 'Toggle Studio navigation' }));
    const savedView = await screen.findByRole('button', { name: 'Liste de article' });
    fireEvent.click(savedView);
    expect(api.push).toHaveBeenCalledWith('/studio/demo/views?craftView=view-1');
  });
});
