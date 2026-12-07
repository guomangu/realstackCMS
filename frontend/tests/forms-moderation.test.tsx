import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ getPublic: vi.fn(), submitPublic: vi.fn(), updateSubmissionPublic: vi.fn(), list: vi.fn(), submissions: vi.fn(), moderateSubmission: vi.fn(), deleteSubmission: vi.fn() }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('@/cms/api/cms-forms-client', () => ({ cmsForms: api }));
import { FormEmbedWidget } from '../src/cms/studio/forms/form-embed-widget';
import { FormSubmissionsPanel } from '../src/cms/studio/forms/form-submissions-panel';
import { FormSecurityEditor } from '../src/cms/studio/forms/form-security-editor';
import { ContentTableView } from '../src/cms/studio/content-table-view';
afterEach(cleanup);
describe('forms wave ten', () => {
 it('navigates wizard and edits own submission by token', async () => {
  api.getPublic.mockResolvedValue({ uid:'x', fields:[{name:'a',label:'A',type:'text'},{name:'b',label:'B',type:'text'}], steps:[{id:'a',label:'One',fields:['a']},{id:'b',label:'Two',fields:['b']}] });
  api.submitPublic.mockResolvedValue({ok:true,id:'s',editToken:'secret',status:'pending'}); api.updateSubmissionPublic.mockResolvedValue({ok:true,id:'s',status:'pending'});
  render(<FormEmbedWidget siteSlug="demo" binding={{meta:{formUid:'x'}} as never}/>); await screen.findByText(/Étape 1/); fireEvent.click(screen.getByText('Suivant')); await screen.findByText(/Étape 2/); fireEvent.click(screen.getByText('Envoyer')); await waitFor(()=>expect(api.submitPublic).toHaveBeenCalled()); fireEvent.click(await screen.findByText('Modifier ma soumission')); await waitFor(()=>expect(api.updateSubmissionPublic).toHaveBeenCalledWith('demo','x','s',expect.any(Object),'secret'));
 });
 it('offers moderation actions and security toggles', async () => {
  api.submissions.mockResolvedValue({items:[{id:'s',status:'received',moderationStatus:'pending',data:{x:1}}]}); api.moderateSubmission.mockResolvedValue({}); api.deleteSubmission.mockResolvedValue({});
  render(<><FormSubmissionsPanel siteSlug="demo" formUid="x"/><FormSecurityEditor form={{accessPolicy:{},steps:[]} as never} onChange={vi.fn()}/></>); await screen.findByText(/modération : pending/); fireEvent.click(screen.getByText('Approuver & publier')); await waitFor(()=>expect(api.moderateSubmission).toHaveBeenCalledWith('demo','s','published')); fireEvent.click(screen.getByText(/Autoriser modification propriétaire/)); fireEvent.click(screen.getByText(/Modération avant publication/)); expect(screen.getByRole('button', {name: /Public/})).toBeTruthy();
 });
 it('renders custom table cells from nested document data', () => {
  render(<ContentTableView siteSlug="demo" entityUid="article" documents={[{id:'d1',slug:'article-valide-w10',status:'published',data:{titre:'Article Valide W10'}} as never]} fields={[{name:'titre',label:'Titre'} as never]} site={null} onOpen={vi.fn()} onReload={vi.fn()}/>);
  expect(screen.getByText('Article Valide W10')).toBeTruthy();
 });
});
