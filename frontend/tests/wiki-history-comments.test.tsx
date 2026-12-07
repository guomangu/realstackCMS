import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({cmsGet:vi.fn(),wikiHistory:vi.fn()}));
vi.mock('@/cms/api/client-base',()=>({cmsGet:api.cmsGet}));
vi.mock('expo-router',()=>({Link:({children,href}: {children:React.ReactNode;href:string})=><a href={href}>{children}</a>}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{wikiHistory:api.wikiHistory}}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
import { CommentThreadWidget } from '../src/cms/renderer/comment-thread-widget';
import { WikiHistoryWidget } from '../src/cms/renderer/wiki-history-widget';
import { SiteThemeEditor } from '../src/cms/studio/theme/site-theme-editor';
import type { SiteThemeConfig } from '../src/cms/types-base';
const config:SiteThemeConfig={mode:'dark',colors:{background:'#000',surface:'#111',text:'#fff',border:'#333',accent:'#55f'},variables:{backgroundImageUrl:'',backgroundVideoUrl:'',logoUrl:'',customVars:{}}};
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('Wiki history, comments and curated themes',()=>{
 it('renders published wiki revisions with versions and summaries',async()=>{api.wikiHistory.mockResolvedValue({items:[{id:'r1',version:1,createdAt:'2026-01-02T10:00:00Z',summary:'Page créée'},{id:'r2',version:2,createdAt:'2026-01-03T10:00:00Z',summary:'Correction'}]});const {container}=render(<WikiHistoryWidget siteSlug="demo" slug="guide"/>);expect(await screen.findByText('Correction')).toBeTruthy();expect(container.textContent).toMatch(/v1 · 2 janv\. 2026/);expect(api.wikiHistory).toHaveBeenCalledWith('demo','guide',undefined);});
 it('sorts comments and reveals five more',async()=>{api.cmsGet.mockResolvedValue({items:Array.from({length:7},(_,i)=>({id:String(i),createdAt:`2026-01-0${i+1}T00:00:00Z`,data:{author:`Auteur ${i+1}`,body:`Commentaire ${i+1}`,postSlug:'guide'}}))});render(<CommentThreadWidget siteSlug="demo" postSlug="guide"/>);expect(await screen.findByText('Commentaire 7')).toBeTruthy();expect(screen.queryByText('Commentaire 2')).toBeNull();fireEvent.click(screen.getByText('Plus anciens'));expect(screen.getByText('Commentaire 1')).toBeTruthy();expect(screen.queryByText('Commentaire 7')).toBeNull();fireEvent.click(screen.getByText('Afficher plus'));expect(screen.getByText('Commentaire 6')).toBeTruthy();});
 it('retains one-click curated theme presets',()=>{render(<SiteThemeEditor initial={config} onSave={vi.fn().mockResolvedValue(undefined)}/>);expect(screen.getByText('Néon Créatif')).toBeTruthy();expect(screen.getByText('Papier Clair')).toBeTruthy();});
});
