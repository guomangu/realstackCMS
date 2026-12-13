import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
const api = vi.hoisted(() => ({ draft: vi.fn(), update: vi.fn() }));
vi.mock('../src/cms/api/cms-craft-client', () => ({ cmsCraft: { draft: api.draft, revisions: vi.fn() } }));
vi.mock('../src/cms/api/cms-content-client', () => ({ cmsContent: { update: api.update, publish: vi.fn(), unpublish: vi.fn(), discardDraft: vi.fn(), clone: vi.fn() } }));
vi.mock('../src/cms/api/cms-admin-client', () => ({ cmsAdmin: { listReleases: vi.fn(), listComponents: vi.fn(), generateSlug: vi.fn(), addReleaseItem: vi.fn() } }));
vi.mock('../src/cms/api/cms-workflows-client', () => ({ cmsWorkflows: { list: vi.fn(), setStage: vi.fn() } }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [] } }) }));
vi.mock('../src/cms/studio/doc-field-input', () => ({ DocFieldInput: ({ field, value, onChange }: { field: { label: string }; value: string; onChange: (value: string) => void }) => <input aria-label={field.label} value={value ?? ''} onChange={(event) => onChange(event.currentTarget.value)} /> }));
import { cmsCraft } from '../src/cms/api/cms-craft-client';
import { cmsContent } from '../src/cms/api/cms-content-client';
import { DocEditForm } from '../src/cms/studio/doc-edit-form';

const renderForm = () => render(<DocEditForm siteSlug="demo" entityUid="article" doc={{ id: 'doc-1', data: { title: 'Initial' }, status: 'draft' } as never} fields={[{ name: 'title', label: 'Titre', fieldType: 'string' } as never]} onSaved={vi.fn()} onClose={vi.fn()} />);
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
