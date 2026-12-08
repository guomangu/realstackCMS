import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LivePreviewSplitPane } from '../src/cms/studio/live-preview-split-pane';
import { ConditionBuilder } from '../src/cms/studio/condition-builder';
import { FooterActionBar } from '../src/cms/studio/footer-action-bar';
import { SplitSaveButton } from '../src/cms/studio/split-save-button';
vi.mock('../src/cms/api/cms-authoring-pro-client', () => ({ cmsAuthoringPro: { inbox: vi.fn().mockResolvedValue({items:[]}), markRead: vi.fn(), markAllRead: vi.fn() } }));
import { NotificationInboxDrawer } from '../src/cms/studio/notification-inbox-drawer';
import { cmsAuthoringPro } from '../src/cms/api/cms-authoring-pro-client';
afterEach(cleanup);
describe('Craft authoring pro controls', () => {
 it('toggles live split preview and share action',()=>{const share=vi.fn();render(<LivePreviewSplitPane value={{title:'Draft'}} onShare={share}/>);fireEvent.click(screen.getByText('Activer le split-screen'));expect(screen.getAllByText(/Draft/)[0]).toBeTruthy();fireEvent.click(screen.getByText('Partager le lien'));expect(share).toHaveBeenCalled();});
 it('builds conditions with all/any matching',()=>{const change=vi.fn();render(<ConditionBuilder onChange={change}/>);fireEvent.click(screen.getByText('N importe lequel'));expect(change).toHaveBeenCalledWith(expect.objectContaining({match:'any'}));});
 it('offers bulk actions only when selected',()=>{const action=vi.fn();render(<FooterActionBar count={2} onAction={action}/>);fireEvent.click(screen.getByText('Activer'));expect(action).toHaveBeenCalledWith('publish');});
 it('exposes split save actions',()=>{const save=vi.fn();render(<SplitSaveButton onSave={save} onContinue={vi.fn()} onDraft={vi.fn()}/>);fireEvent.click(screen.getByText('Enregistrer'));expect(save).toHaveBeenCalled();});
 it('opens the site-scoped notification inbox',async()=>{render(<NotificationInboxDrawer siteSlug="demo" visible onClose={vi.fn()}/>);expect(screen.getByText('Boîte de réception')).toBeTruthy();await waitFor(()=>expect(cmsAuthoringPro.inbox).toHaveBeenCalledWith('demo'));});
});
