import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { craftTokens } from '../src/constants/craft-tokens';
import { cmsAdmin } from '../src/cms/api/cms-admin-client';
import { cmsCraft } from '../src/cms/api/cms-craft-client';
vi.spyOn(cmsAdmin, 'listEntityTypes').mockResolvedValue({ items: [{ uid: 'article', displayName: 'Articles' }] } as never);
vi.spyOn(cmsCraft, 'listViews').mockResolvedValue({ items: [{ id: 'recent', name: 'Récents' }] });
vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn() }) }));
import { CraftSidebar } from '../src/cms/studio/craft-sidebar';
afterEach(cleanup);
describe('Craft UI harmonization', () => {
    it('loads content entries and saved views dynamically', async () => {
        render(<CraftSidebar slug="demo"/>);
        await waitFor(() => expect(screen.getByText('Articles')).toBeTruthy());
        expect(cmsCraft.listViews).toHaveBeenCalled();
    });
    it('opens Cmd/Ctrl+K launcher and searches atelier features', async () => {
        render(<CraftSidebar slug="demo"/>);
        fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
        const dialog = screen.getByRole('dialog', { name: 'Search Studio features' });
        fireEvent.change(within(dialog).getByLabelText('Search Studio features'), { target: { value: 'Commerce' } });
        await waitFor(() => expect(screen.getAllByText(/Commerce/).length).toBeGreaterThan(0));
    });
    it('uses the shared Craft editorial palette', () => {
        expect(craftTokens).toMatchObject({ canvas: '#F4F5F7', card: '#FFFFFF', border: '#E2E5EB' });
    });
});
