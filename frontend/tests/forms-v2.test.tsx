import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), update: vi.fn(), duplicate: vi.fn(), remove: vi.fn(), getPublic: vi.fn(), submitPublic: vi.fn(), entityList: vi.fn(), submissions: vi.fn().mockResolvedValue({ items: [] }), moderateSubmission: vi.fn(), deleteSubmission: vi.fn() }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: (_fetch: unknown, key: string) => ({ data: { items: key.includes('entities') ? [{ uid: 'article', displayName: 'Article', fields: [{ name: 'title' }, { name: 'body' }] }] : [] }, loading: false, error: null, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-forms-client', () => ({ cmsForms: { list: api.list, create: api.create, update: api.update, duplicate: api.duplicate, remove: api.remove, getPublic: api.getPublic, submitPublic: api.submitPublic, submissions: api.submissions, moderateSubmission: api.moderateSubmission, deleteSubmission: api.deleteSubmission } }));
vi.mock('@/cms/api/cms-admin-client', () => ({ cmsAdmin: { listEntityTypes: api.entityList } }));
import { evalFormCondition, evalFormFormula, computeFormValues } from '../src/cms/studio/forms/form-runtime-logic';
import { FormBuilderWorkspace } from '../src/cms/studio/forms/form-builder-workspace';
import { FormEmbedWidget } from '../src/cms/studio/forms/form-embed-widget';
afterEach(() => cleanup());
describe('Webform v2 runtime and builder', () => {
  it('evaluates safe formulas and field conditions', () => {
    expect(evalFormFormula('(price * qty) + sum(lines.amount)', { price: 4, qty: 3, lines: [{ amount: 2 }, { amount: 5 }] })).toBe(19);
    expect(evalFormCondition({ field: 'qty', op: 'gt', value: 1 }, { qty: 2 })).toBe(true);
    expect(evalFormCondition({ field: 'kind', op: 'in', value: ['a', 'b'] }, { kind: 'b' })).toBe(true);
    expect(computeFormValues([{ name: 'total', label: 'Total', type: 'computed', formula: 'qty * price' }], { qty: 3, price: 6 }).total).toBe(18);
  });
  it('creates, edits, duplicates, removes forms and maps content fields', async () => {
    const form = { id: 'f1', siteId: 's1', uid: 'contact', name: 'Contact', entityUid: null, fields: [], status: 'draft', createdAt: '' };
    api.create.mockResolvedValue(form); api.update.mockResolvedValue(form); api.duplicate.mockResolvedValue({ ...form, uid: 'contact-copy' }); api.remove.mockResolvedValue({ deleted: true });
    render(<FormBuilderWorkspace siteSlug="demo" />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Nom' }), { target: { value: 'Contact' } }); fireEvent.change(screen.getByRole('textbox', { name: 'Identifiant UID' }), { target: { value: 'contact' } });
    fireEvent.click(screen.getByRole('button', { name: 'Nouveau formulaire' })); await screen.findByText('Contact — contact'); fireEvent.click(screen.getByRole('button', { name: '+ Texte' }));
    fireEvent.click(screen.getByRole('button', { name: /Création automatique d’entité/ })); fireEvent.click(screen.getByRole('button', { name: 'Article' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' })); await waitFor(() => expect(api.update).toHaveBeenCalledWith('demo', 'contact', expect.anything())); await screen.findByText('Formulaire enregistré.');
    fireEvent.click(screen.getByRole('button', { name: 'Dupliquer' })); await waitFor(() => expect(api.duplicate).toHaveBeenCalledWith('demo', 'contact', { name: 'Contact (copie)' })); await screen.findByText('Contact — contact-copy');
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' })); await waitFor(() => expect(api.remove).toHaveBeenCalledWith('demo', 'contact-copy'));
  });
  it('labels wizard step pills with title before label and id fallbacks', async () => {
    api.create.mockResolvedValue({ id:'f2', siteId:'s1', uid:'steps', name:'Steps', entityUid:null, fields:[], steps:[{ id:'s1', title:'Titre' }], status:'draft', createdAt:'' });
    render(<FormBuilderWorkspace siteSlug="demo" />);
    fireEvent.change(screen.getByRole('textbox', { name:'Nom' }), { target:{ value:'Steps' } }); fireEvent.change(screen.getByRole('textbox', { name:'Identifiant UID' }), { target:{ value:'steps' } });
    fireEvent.click(screen.getByRole('button', { name:'Nouveau formulaire' }));
    expect(await screen.findByRole('button', { name:'Titre' })).toBeTruthy();
  });
  it('adds and removes repeaters, computes live values and submits', async () => {
    api.getPublic.mockResolvedValue({ uid: 'order', name: 'Order', fields: [{ name: 'qty', label: 'Quantité', type: 'number' }, { name: 'price', label: 'Prix', type: 'number' }, { name: 'total', label: 'Total', type: 'computed', formula: 'qty * price' }, { name: 'note', label: 'Note', type: 'text', showIf: { field: 'qty', op: 'eq', value: 2 } }, { name: 'lines', label: 'Lignes', type: 'repeater', subFields: [{ name: 'item', label: 'Article', type: 'text' }] }] });
    api.submitPublic.mockResolvedValue({ ok: true, id: 'sub-1', status: 'received', targetDocumentId: 'doc-1' });
    render(<FormEmbedWidget binding={{ id: 'embed', kind: 'field', path: 'form', widget: 'plugin:FormEmbedWidget', meta: { formUid: 'order' } } as never} />);
    await screen.findByText('Total : 0'); fireEvent.change(screen.getByRole('textbox', { name: 'Quantité' }), { target: { value: '2' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Prix' }), { target: { value: '5' } }); expect(screen.getByText('Total : 10')).toBeTruthy(); expect(screen.getByRole('textbox', { name: 'Note' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '+ Ajouter' })); expect(screen.getByRole('button', { name: 'Retirer' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer' })); await waitFor(() => expect(api.submitPublic).toHaveBeenCalled()); expect(await screen.findByText(/doc-1/)).toBeTruthy();
  });
});
