import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({cmsGet:vi.fn()}));
vi.mock('@/cms/api/client-base',()=>({cmsGet:api.cmsGet}));
vi.mock('expo-router',()=>({Link:({children,href}: {children:React.ReactNode;href:string})=><a href={href}>{children}</a>}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
import { CommentThreadWidget } from '../src/cms/renderer/comment-thread-widget';
import { SiteThemeEditor } from '../src/cms/studio/theme/site-theme-editor';
import type { SiteThemeConfig } from '../src/cms/types-base';
const config:SiteThemeConfig={mode:'dark',colors:{background:'#000',surface:'#111',text:'#fff',border:'#333',accent:'#55f'},variables:{backgroundImageUrl:'',backgroundVideoUrl:'',logoUrl:'',customVars:{}}};
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('comments and theme presets',()=>{
 it('filters comments by postSlug and renders matching author and body',async()=>{api.cmsGet.mockResolvedValue({items:[{id:'1',data:{postSlug:'guide',author:'Ada',body:'Bonjour'}},{id:'2',data:{postSlug:'other',author:'Bob',body:'Autre'}}]});render(<CommentThreadWidget siteSlug="demo" postSlug="guide"/>);expect(await screen.findByText('Ada')).toBeTruthy();expect(screen.getByText('Bonjour')).toBeTruthy();expect(screen.queryByText('Bob')).toBeNull();expect(api.cmsGet).toHaveBeenCalledWith('/api/v1/render/demo/comments?postSlug=guide');});
 it('applies and saves neon and paper presets',async()=>{const save=vi.fn().mockResolvedValue(undefined);render(<SiteThemeEditor initial={config} onSave={save}/>);fireEvent.click(screen.getByText('Néon Créatif'));fireEvent.click(screen.getByText('Enregistrer le thème'));await waitFor(()=>expect(save).toHaveBeenLastCalledWith(expect.objectContaining({mode:'dark',colors:expect.objectContaining({background:'#14121F',accent:'#F0ABFC'})})));fireEvent.click(screen.getByText('Papier Clair'));fireEvent.click(screen.getByText('Enregistrer le thème'));await waitFor(()=>expect(save).toHaveBeenLastCalledWith(expect.objectContaining({mode:'light',colors:expect.objectContaining({background:'#FCFBF7',text:'#242424',accent:'#174EA6'})})));});
});
