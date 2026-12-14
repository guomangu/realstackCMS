import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ContentTableView } from '../src/cms/studio/content-table-view';
const admin = vi.hoisted(() => ({ saveEntityLayout: vi.fn() }));
const craft = vi.hoisted(() => ({ saveView: vi.fn() }));
vi.mock('../src/cms/api/cms-admin-client', () => ({ cmsAdmin: admin }));
vi.mock('../src/cms/api/cms-content-client', () => ({ cmsContent: {} }));
vi.mock('../src/cms/api/cms-craft-client', () => ({ cmsCraft: craft }));
vi.mock('../src/cms/api/cms-craft-pro-ops-client', () => ({ cmsCraftProOps: { moveEntry: vi.fn(), saveInline: vi.fn() } }));
vi.mock('../src/cms/studio/content-filter-bar', () => ({ ContentFilterBar: () => null }));
vi.mock('../src/cms/studio/contextual-flow-buttons', () => ({ ContextualFlowButtons: () => null }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
beforeEach(() => { craft.saveView.mockResolvedValue({}); });
const fields = [{ name: 'title', label: 'Title' }, { name: 'author', label: 'Author' }] as never[];
const document = { id: 'doc-1', slug: 'layout', status: 'draft', data: { title: 'Field layout', author: 'Ada' } } as never;
const renderTable = (listConfig?: Record<string, unknown>) => render(<ContentTableView siteSlug="demo" entityUid="article" documents={[document]} fields={fields} listConfig={listConfig} site={null} onOpen={vi.fn()} onReload={vi.fn()} />);

describe('Content table layout persistence', () => {
  it('announces row selection state to web assistive technology', () => {
    renderTable();
    expect(screen.getByRole('checkbox', { name: 'Sélectionner layout' }).getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sélectionner layout' }));
    expect(screen.getByRole('checkbox', { name: 'Sélectionner layout' }).getAttribute('aria-checked')).toBe('true');
  });
  it('saves an automatically named content view with its query', async () => {
    renderTable(); fireEvent.click(screen.getByRole('button', { name: 'Enregistrer cette vue' }));
    await waitFor(() => expect(craft.saveView).toHaveBeenCalledTimes(1));
    const payload = craft.saveView.mock.calls[0][1] as { name: string; entityUid: string };
    expect(payload.entityUid).toBe('article'); expect(payload.name).toMatch(/^Liste de article · \d{4}-\d{2}-\d{2}T/);
  });
  it('saves the API listConfig contract and hydrates columns from the returned config', async () => {
    admin.saveEntityLayout.mockResolvedValue({ listConfig: { columns: ['title', 'author'], defaultSort: 'createdAt' } });
    const table = renderTable({ columns: ['title'], defaultSort: 'updatedAt' });
    fireEvent.click(screen.getByText('⚙ Colonnes'));
    expect(screen.getByRole('button', { name: '□ Author' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '□ Author' }));
    expect(screen.getByRole('button', { name: '☑ Author' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Créé' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(admin.saveEntityLayout).toHaveBeenCalledWith('demo', 'article', { listConfig: { columns: ['title', 'author'], defaultSort: 'createdAt' } }));
    const savedConfig = admin.saveEntityLayout.mock.calls[0][2].listConfig as Record<string, unknown>;
    table.unmount();
    renderTable(savedConfig);
    expect(screen.getByText('Ada')).toBeTruthy();
    fireEvent.click(screen.getByText('⚙ Colonnes'));
    expect(screen.getByRole('button', { name: '☑ Author' })).toBeTruthy();
    expect(screen.getByText('Tri par défaut : createdAt')).toBeTruthy();
  });
});
