import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const api = vi.hoisted(() => ({ draft: vi.fn(), update: vi.fn() }));
vi.mock('../src/cms/api/cms-craft-client', () => ({ cmsCraft: { draft: api.draft, revisions: vi.fn() } }));
vi.mock('../src/cms/api/cms-content-client', () => ({ cmsContent: { update: api.update, publish: vi.fn(), unpublish: vi.fn(), discardDraft: vi.fn(), clone: vi.fn() } }));
vi.mock('../src/cms/api/cms-admin-client', () => ({ cmsAdmin: { listReleases: vi.fn(), listComponents: vi.fn(), generateSlug: vi.fn(), addReleaseItem: vi.fn() } }));
vi.mock('../src/cms/api/cms-workflows-client', () => ({ cmsWorkflows: { list: vi.fn(), setStage: vi.fn() } }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [] } }) }));
vi.mock('../src/cms/studio/doc-field-input', () => ({ DocFieldInput: ({ field, value, onChange }: { field: { label: string; fieldType?: string }; value: unknown; onChange: (value: unknown) => void }) => <input aria-label={field.label} value={Array.isArray(value) ? value.join(',') : String(value ?? '')} onChange={(event) => onChange(field.fieldType === 'relation' ? (event.currentTarget.value ? [event.currentTarget.value] : []) : event.currentTarget.value)} /> }));
import { cmsCraft } from '../src/cms/api/cms-craft-client';
import { cmsContent } from '../src/cms/api/cms-content-client';
import { DocEditForm } from '../src/cms/studio/doc-edit-form';
import { usePreviewEdit } from '../src/cms/studio/use-preview-edit';

const renderForm = () => render(<DocEditForm siteSlug="demo" entityUid="article" doc={{ id: 'doc-1', data: { title: 'Initial' }, status: 'draft' } as never} fields={[{ name: 'title', label: 'Titre', fieldType: 'string' } as never]} onSaved={vi.fn()} onClose={vi.fn()} />);
function SaveHarness({ onReload }: { onReload: () => void }) { const editor = usePreviewEdit('demo', onReload); const doc = { id: 'doc-1', data: { title: 'Initial' }, relations: {}, status: 'draft' } as never; return <>{!editor.editing ? <button onClick={() => editor.open(doc, '')}>Ouvrir éditeur</button> : null}{editor.editing ? <DocEditForm siteSlug="demo" entityUid="article" doc={editor.editing.doc} fields={[{ name: 'title', label: 'Titre', fieldType: 'string' } as never]} onSaved={editor.handleSaved} onClose={editor.close}/> : null}</>; }
const editTitle = (value: string) => fireEvent.change(screen.getByLabelText('Titre'), { target: { value } });
const advanceAutosave = async (ms = 700) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => { api.draft.mockResolvedValue({}); api.update.mockResolvedValue({}); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });

describe('Studio document autosave status', () => {
  it('renders web field markers on their matching field containers', () => {
    render(<DocEditForm siteSlug="demo" entityUid="article" doc={{ id: 'doc-1', data: { title: 'Initial', eyebrow: 'News' }, status: 'draft' } as never} fields={[{ name: 'title', label: 'Titre', fieldType: 'string' } as never, { name: 'eyebrow', label: 'Surtitre', fieldType: 'string' } as never]} onSaved={vi.fn()} onClose={vi.fn()} />);
    const titleField = document.querySelector('[data-craft-field="title"]');
    const eyebrowField = document.querySelector('[data-craft-field="eyebrow"]');
    expect(titleField).toBeTruthy();
    expect(eyebrowField).toBeTruthy();
    expect(titleField).not.toBe(eyebrowField);
    expect(titleField?.querySelector('[placeholder="Field"]')).toBeTruthy();
  });
  it('debounces edits and announces a successful autosave', async () => {
    vi.useFakeTimers(); let resolveSave!: (value: unknown) => void;
    api.draft.mockImplementationOnce(() => new Promise((resolve) => { resolveSave = resolve; }));
    renderForm(); editTitle('Updated');
    expect(screen.getByText('Modifications en attente d’autosauvegarde…')).toBeTruthy();
    await advanceAutosave(699); expect(cmsCraft.draft).not.toHaveBeenCalled();
    await advanceAutosave(1); expect(cmsCraft.draft).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Autosauvegarde en cours…')).toBeTruthy();
    await act(async () => { resolveSave({}); });
    expect(screen.getByText('Autosauvegarde enregistrée.')).toBeTruthy();
  });
  it('announces failure, keeps the form dirty, and preserves manual save', async () => {
    vi.useFakeTimers(); api.draft.mockRejectedValueOnce(new Error('offline')); renderForm(); editTitle('Private edit');
    await advanceAutosave();
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByRole('alert').textContent).toContain('Vos modifications ne sont pas enregistrées');
    const leave = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(leave);
    expect(leave.defaultPrevented).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer brouillon' }));
    await act(async () => { await Promise.resolve(); });
    expect(cmsContent.update).toHaveBeenCalledWith('demo', 'article', 'doc-1', { data: { title: 'Private edit' } });
  });
  it('keeps the editor open and shows success after the parent refreshes', async () => {
    const reload = vi.fn(); render(<SaveHarness onReload={reload}/>); fireEvent.click(screen.getByText('Ouvrir éditeur')); fireEvent.click(screen.getByRole('button', { name: 'Enregistrer brouillon' }));
    await waitFor(() => expect(screen.getByText('Brouillon enregistré.')).toBeTruthy()); expect(reload).toHaveBeenCalledTimes(1);
  });
  it('sends selected relation ids at the API relations field', async () => {
    const doc = { id: 'doc-1', data: { title: 'Initial' }, relations: { author: { id: 'author-1' } }, status: 'draft' } as never;
    render(<DocEditForm siteSlug="demo" entityUid="article" doc={doc} fields={[{ name: 'title', label: 'Titre', fieldType: 'string' }, { name: 'author', label: 'Auteur', fieldType: 'relation' }] as never} onSaved={vi.fn()} onClose={vi.fn()}/>);
    fireEvent.change(screen.getByLabelText('Auteur'), { target: { value: 'author-2' } }); fireEvent.click(screen.getByRole('button', { name: 'Enregistrer brouillon' }));
    await waitFor(() => expect(cmsContent.update).toHaveBeenCalledWith('demo', 'article', 'doc-1', { data: { title: 'Initial' }, relations: { author: ['author-2'] } }));
  });
  it('sends relation fields separately and preserves an empty value to clear links', async () => {
    const doc = { id: 'doc-1', data: { title: 'Initial', author: ['stale-id'] }, relations: { author: { id: 'author-1' } }, status: 'draft' } as never;
    render(<DocEditForm siteSlug="demo" entityUid="article" doc={doc} fields={[{ name: 'title', label: 'Titre', fieldType: 'string' }, { name: 'author', label: 'Auteur', fieldType: 'relation' }] as never} onSaved={vi.fn()} onClose={vi.fn()}/>);
    fireEvent.change(screen.getByLabelText('Auteur'), { target: { value: '' } }); fireEvent.click(screen.getByRole('button', { name: 'Enregistrer brouillon' }));
    await waitFor(() => expect(cmsContent.update).toHaveBeenCalledWith('demo', 'article', 'doc-1', { data: { title: 'Initial' }, relations: { author: [] } }));
  });
  it('does not let an older success replace the latest autosave failure', async () => {
    vi.useFakeTimers(); let resolveOld!: (value: unknown) => void;
    api.draft.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; })).mockRejectedValueOnce(new Error('offline'));
    renderForm(); editTitle('Version one'); await advanceAutosave(); editTitle('Version two'); await advanceAutosave();
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByRole('alert').textContent).toContain('Vos modifications ne sont pas enregistrées');
    await act(async () => { resolveOld({}); });
    expect(screen.getByRole('alert').textContent).toContain('Vos modifications ne sont pas enregistrées');
  });
});
