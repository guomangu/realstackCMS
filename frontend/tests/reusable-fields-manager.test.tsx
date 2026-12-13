import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { cmsAdmin } from '../src/cms/api/cms-admin-client';
import { cmsCraft } from '../src/cms/api/cms-craft-client';
import { ReusableFieldsManager } from '../src/cms/studio/reusable-fields-manager';
import type { CmsEntityType } from '../src/cms/types';

vi.mock('../src/cms/api/cms-admin-client', () => ({ cmsAdmin: { addField: vi.fn() } }));
vi.mock('../src/cms/api/cms-craft-client', () => ({ cmsCraft: { listReusableFields: vi.fn(), createReusableField: vi.fn() } }));
afterEach(cleanup);
const entities = [{ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', kind: 'collection', icon: '', hasGeo: false, fields: [] }] as CmsEntityType[];
beforeEach(() => { vi.clearAllMocks(); vi.mocked(cmsCraft.listReusableFields).mockResolvedValue({ items: [] }); });

describe('ReusableFieldsManager', () => {
  it('creates a reusable field, selects a target, and instantiates its identity', async () => {
    vi.mocked(cmsCraft.createReusableField).mockResolvedValue({ id: 'reusable-1', name: 'body', label: 'Corps éditorial', fieldType: 'text' });
    render(<ReusableFieldsManager siteSlug="demo" entities={entities} onInstantiated={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Identifiant'), { target: { value: 'body' } });
    fireEvent.change(screen.getByLabelText('Libellé'), { target: { value: 'Corps éditorial' } });
    fireEvent.click(screen.getByTestId('reusable-field-type')); fireEvent.click(screen.getByText('Texte long'));
    fireEvent.click(screen.getByRole('button', { name: 'Créer un champ réutilisable' }));
    await screen.findByTestId('reusable-field-item');
    expect(cmsCraft.createReusableField).toHaveBeenCalledWith('demo', { name: 'body', label: 'Corps éditorial', fieldType: 'text', config: {} });
    fireEvent.click(screen.getByRole('button', { name: 'Articles' }));
    const instantiate = screen.getByRole('button', { name: /^Instancier Corps éditorial$/ });
    await waitFor(() => expect((instantiate as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(instantiate);
    await waitFor(() => expect(cmsAdmin.addField).toHaveBeenCalledWith('demo', 'article', expect.objectContaining({ name: 'body', label: 'Corps éditorial', fieldType: 'text', reusableFieldId: 'reusable-1' })));
    expect(screen.getByTestId('reusable-fields-success').textContent).toContain('ajouté à Articles');
  });

  it('announces creation failures accessibly', async () => {
    vi.mocked(cmsCraft.createReusableField).mockRejectedValue(new Error('server detail'));
    render(<ReusableFieldsManager siteSlug="demo" entities={entities} onInstantiated={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Identifiant'), { target: { value: 'body' } });
    fireEvent.change(screen.getByLabelText('Libellé'), { target: { value: 'Corps éditorial' } });
    fireEvent.click(screen.getByRole('button', { name: 'Créer un champ réutilisable' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Impossible de créer ce champ réutilisable');
  });
});
