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
 it('offers palette entries for forms and community widgets',()=>{render(<CanvasPalette add={vi.fn()}/>);expect(screen.getByText('+ Formulaire')).toBeTruthy();expect(screen.getByText('+ Réactions')).toBeTruthy();expect(screen.getByText('+ Sommaire Wiki')).toBeTruthy();});
 it('renders the reaction bar likes contract',()=>{render(<>{renderCanvasWidget({node:{id:'r',type:'ui.reaction_bar',props:{entityUid:'post',docId:'1',likes:7}},data:[],siteSlug:'demo'})}</>);expect(screen.getByText("👍 J'aime (7)")).toBeTruthy();});
 it('searches and links public results using the backend url field',async()=>{api.searchPublic.mockResolvedValue({items:[{id:'a',title:'Guide',url:'/wiki/guide',excerpt:'Aide'}]});render(<SiteSearchBar siteSlug="demo"/>);fireEvent.change(screen.getByRole('textbox',{name:'Rechercher sur le site'}),{target:{value:'guide'}});fireEvent.click(screen.getByText('Rechercher'));await screen.findByText('Guide');const link=document.querySelector('a[href="/s/demo/wiki/guide"]');expect(link).toBeTruthy();expect(api.searchPublic).toHaveBeenCalledWith('demo','guide');});
});
