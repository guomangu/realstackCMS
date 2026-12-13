import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactElement<{ href?: string }> }) => React.cloneElement(children, { href }) }));
vi.mock('../src/cms/studio/forms/form-embed-widget', () => ({ FormEmbedWidget: () => <div><label>Titre<input/></label><label>Publication<textarea/></label><button>Envoyer</button></div> }));
vi.mock('../src/cms/api/cms-community-client', () => ({ cmsCommunity: { publicTypes: vi.fn().mockResolvedValue({ items: [{ uid: 'post', displayName: 'Publications' }] }) } }));
import { SocialSiteShell } from '../src/cms/renderer/social-site-shell';
import { SocialComposerWidget } from '../src/cms/renderer/social-composer-widget';
import { SocialSearchDrawer } from '../src/cms/renderer/social-search-drawer';
afterEach(cleanup);
describe('social public shell', () => {
  it('uses accessible live routes and keeps the feed centered in the shell', () => {
    render(<SocialSiteShell siteSlug="demo" siteName="Photos" detail={false}><div>Feed</div></SocialSiteShell>);
    expect(screen.getByTestId('social-home-feed')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Navigation sociale' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Accueil' }).getAttribute('href')).toBe('/s/demo');
    expect(screen.getByRole('link', { name: 'Mon compte' }).getAttribute('href')).toBe('/s/demo/compte');
  });
  it('opens the actual CMS composer only on request and closes it with Escape', async () => {
    render(<SocialComposerWidget siteSlug="demo" formUid="publier-post"/>);
    expect(screen.queryByLabelText('Titre')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Créer une publication' }));
    expect(screen.getByRole('dialog', { name: 'Créer une publication' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Titre' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Créer une publication' })).toBeTruthy());
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Créer une publication' }), { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Créer une publication' })).toBeNull();
  });
  it('keeps the existing search and filters behind a compact control', async () => {
    render(<SocialSearchDrawer siteSlug="demo"/>);
    expect(screen.queryByLabelText('Rechercher sur le site')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Rechercher et filtrer' }));
    expect(screen.getByRole('dialog', { name: 'Rechercher et filtrer' })).toBeTruthy();
    expect(await screen.findByLabelText('Filtrer par #hashtag')).toBeTruthy();
    expect(screen.getByText('Récents')).toBeTruthy();
  });
});
