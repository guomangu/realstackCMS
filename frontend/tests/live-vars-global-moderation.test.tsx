import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({listAll:vi.fn(),moderate:vi.fn()}));
vi.mock('@/cms/api/cms-forms-client',()=>({cmsForms:{listAllSubmissions:api.listAll,moderateSubmission:api.moderate}}));
vi.mock('expo-router',()=>({Link:({href,asChild,children}: {href:string;asChild?:boolean;children:React.ReactElement})=>asChild?React.cloneElement(children as React.ReactElement<Record<string,unknown>>,{href}):<a href={href}>{children}</a>}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
import { SiteVarsContext } from '../src/cms/renderer/site-vars-context';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
import { ModerationQueuePanel } from '../src/cms/studio/forms/moderation-queue-panel';
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('live site variables and global moderation',()=>{
 it('interpolates nested variables in CanvasRenderer widgets',()=>{render(<SiteVarsContext.Provider value={{slogan:'Créer ensemble',brand:{name:'Atelier'}}}><CanvasRenderer siteSlug="demo" nodes={[{id:'h',type:'ui.heading_text',props:{title:'{{var.slogan}}'}},{id:'r',type:'ui.rich_text',props:{text:'Bienvenue chez {{var.brand.name}}'}},{id:'b',type:'ui.badge_chip',props:{label:'{{var.missing}}'}}] as never}/></SiteVarsContext.Provider>);expect(screen.getByText('Créer ensemble')).toBeTruthy();expect(screen.getByText('Bienvenue chez Atelier')).toBeTruthy();expect(screen.queryByText('{{var.missing}}')).toBeNull();});
 it('lists cross-form pending entries and approves one click',async()=>{api.listAll.mockResolvedValue({items:[{id:'s1',formUid:'contact',formName:'Contact',status:'pending',data:{email:'a@example.test'}}]});api.moderate.mockResolvedValue({ok:true});render(<ModerationQueuePanel siteSlug="demo"/>);expect(await screen.findByText('Contact')).toBeTruthy();expect(screen.getByText('{"email":"a@example.test"}')).toBeTruthy();fireEvent.click(screen.getByText('Approuver'));await waitFor(()=>expect(api.moderate).toHaveBeenCalledWith('demo','s1','published'));expect(api.listAll).toHaveBeenCalledWith('demo','pending');});
});
