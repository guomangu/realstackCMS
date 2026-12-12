import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({getPublic:vi.fn(),searchPublic:vi.fn()}));
vi.mock('@/cms/api/cms-forms-client',()=>({cmsForms:{getPublic:api.getPublic}}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{searchPublic:api.searchPublic}}));
vi.mock('expo-router',()=>({Link:({href,asChild,children}: {href:string;asChild?:boolean;children:React.ReactElement})=>asChild?React.cloneElement(children as React.ReactElement<Record<string,unknown>>,{href}):<a href={href}>{children}</a>,useLocalSearchParams:()=>({siteSlug:'demo'})}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
import { renderCanvasWidget } from '../src/cms/renderer/canvas-widgets';
import { CanvasPalette } from '../src/cms/studio/canvas/palette';
import { SiteSearchBar } from '../src/cms/renderer/site-search-bar';
afterEach(cleanup);
describe('form embed and public search',()=>{
 it('renders ui.form_embed as a live form widget',async()=>{api.getPublic.mockResolvedValue({id:'1',siteId:'1',uid:'contact',name:'Contact',entityUid:null,status:'published',createdAt:'',fields:[{name:'email',label:'Email',type:'email'}],steps:[]});render(<>{renderCanvasWidget({node:{id:'f',type:'ui.form_embed',props:{formUid:'contact'}},data:[],siteSlug:'demo'})}</>);await waitFor(()=>expect(api.getPublic).toHaveBeenCalledWith('demo','contact'));expect(await screen.findByRole('textbox',{name:'Email'})).toBeTruthy();});
 it('offers localized palette entries for forms, chat, bookmarks, and community widgets',()=>{render(<CanvasPalette add={vi.fn()}/>);expect(screen.getByText('+ Formulaire')).toBeTruthy();expect(screen.getByText('+ Réactions')).toBeTruthy();expect(screen.getByText('+ Sommaire Wiki')).toBeTruthy();expect(screen.getByText('+ Chat en direct')).toBeTruthy();expect(screen.getByText('+ Bouton Favori')).toBeTruthy();});
 it('uses one localized palette entry when the server also returns built-in contracts',()=>{render(<CanvasPalette add={vi.fn()} saved={[{type:'ui.live_chat',name:'live_chat',propsSchema:{}},{type:'ui.bookmark_button',name:'bookmark_button',propsSchema:{}}] as never}/>);expect(screen.getAllByText('+ Chat en direct')).toHaveLength(1);expect(screen.getAllByText('+ Bouton Favori')).toHaveLength(1);});
 it('asks anonymous visitors to sign in before liking',()=>{render(<>{renderCanvasWidget({node:{id:'r',type:'ui.reaction_bar',props:{entityUid:'post',docId:'1',likes:7}},data:[],siteSlug:'demo'})}</>);const link=screen.getByRole('link',{name:"Connectez-vous pour aimer (7)"});expect(link.getAttribute('href')).toBe('/s/demo/compte');});
 it('searches and links public results using the backend url field',async()=>{api.searchPublic.mockResolvedValue({items:[{id:'a',title:'Guide',url:'/wiki/guide',excerpt:'Aide'}]});render(<SiteSearchBar siteSlug="demo"/>);fireEvent.change(screen.getByRole('textbox',{name:'Rechercher sur le site'}),{target:{value:'guide'}});fireEvent.click(screen.getByText('Rechercher'));await screen.findByText('Guide');const link=document.querySelector('a[href="/s/demo/wiki/guide"]');expect(link).toBeTruthy();expect(api.searchPublic).toHaveBeenCalledWith('demo','guide');});
});
