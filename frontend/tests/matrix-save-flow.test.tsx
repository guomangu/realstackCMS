import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const api = vi.hoisted(() => ({ update: vi.fn().mockResolvedValue({}), draft: vi.fn().mockResolvedValue({}) }));
vi.mock('../src/cms/api/cms-content-client', () => ({ cmsContent: { ...api, publish: vi.fn(), unpublish: vi.fn(), discardDraft: vi.fn(), clone: vi.fn() } }));
vi.mock('../src/cms/api/cms-admin-client', () => ({ cmsAdmin: { listReleases: vi.fn(), listComponents: vi.fn(), generateSlug: vi.fn(), addReleaseItem: vi.fn() } }));
vi.mock('../src/cms/api/cms-workflows-client', () => ({ cmsWorkflows: { list: vi.fn(), setStage: vi.fn() } }));
vi.mock('../src/cms/api/cms-craft-client', () => ({ cmsCraft: { draft: vi.fn().mockResolvedValue({}), revisions: vi.fn() } }));
vi.mock('../src/cms/api/cms-headless-collab-client', () => ({ cmsHeadlessCollab: { comments: vi.fn().mockResolvedValue({ items: [] }), unreadMentions: vi.fn().mockResolvedValue({ items: [] }) } }));
vi.mock('../src/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [] } }) }));
vi.mock('../src/cms/studio/doc-field-input', () => ({ DocFieldInput: () => null }));
vi.mock('../src/cms/studio/use-unsaved-guard', () => ({ useUnsavedGuard: () => {}, confirmDiscardChanges: () => true }));
import { cmsContent } from '../src/cms/api/cms-content-client';
import { DocEditForm } from '../src/cms/studio/doc-edit-form';
afterEach(cleanup);
describe('Matrix persistence flow', () => {
  it('saves edited matrix blocks inside the document data payload', async () => {
    render(<DocEditForm siteSlug="demo" entityUid="article" doc={{ id: 'doc-1', data: {}, status: 'draft' } as never} fields={[{ name: 'body', fieldType: 'matrix' } as never]} onSaved={() => {}} onClose={() => {}}/>);
    fireEvent.click(screen.getByText('+ heading_text'));
    fireEvent.click(screen.getAllByText('Enregistrer')[0]);
    await waitFor(() => expect(cmsContent.update).toHaveBeenCalledWith('demo', 'article', 'doc-1', { data: { body: [expect.objectContaining({ type: 'heading_text' })] } }));
  });
});
