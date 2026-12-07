import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({wikiHistory:vi.fn(),searchPublic:vi.fn()}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{wikiHistory:api.wikiHistory,searchPublic:api.searchPublic}}));
vi.mock('expo-router',()=>({Link:({href,asChild,children}: {href:string;asChild?:boolean;children:React.ReactElement})=>asChild?React.cloneElement(children as React.ReactElement<Record<string,unknown>>,{href}):<a href={href}>{children}</a>}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
import { WikiHistoryWidget } from '../src/cms/renderer/wiki-history-widget';
import { SiteSearchBar } from '../src/cms/renderer/site-search-bar';
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('wiki diffs and hashtag search',()=>{
 it('expands and collapses a revision preview',async()=>{api.wikiHistory.mockResolvedValue({items:[{id:'r1',summary:'Édition',diff:{changedFields:['title'],preview:{title:{before:'Ancien',after:'Nouveau'}}}}]});render(<WikiHistoryWidget siteSlug="demo" slug="guide"/>);fireEvent.click(await screen.findByText('Voir les changements'));expect(screen.getByText('Avant : Ancien')).toBeTruthy();expect(screen.getByText('Après : Nouveau')).toBeTruthy();fireEvent.click(screen.getByText('Masquer les changements'));expect(screen.queryByText('Avant : Ancien')).toBeNull();expect(api.wikiHistory).toHaveBeenCalledWith('demo','guide',undefined);});
 it('filters with a hashtag and searches when only a tag is given',async()=>{api.searchPublic.mockResolvedValue({items:[]});render(<SiteSearchBar siteSlug="demo"/>);fireEvent.change(screen.getByRole('textbox',{name:'Filtrer par #hashtag'}),{target:{value:'#aide'}});fireEvent.click(screen.getByText('Rechercher'));expect(await screen.findByText('Rechercher')).toBeTruthy();expect(api.searchPublic).toHaveBeenCalledWith('demo','',undefined,undefined,'aide');});
 it('clicking a result hashtag immediately filters and deduplicates pills',async()=>{api.searchPublic.mockResolvedValueOnce({items:[{id:'x',title:'Guide',hashtags:['aide','#aide','wiki']}] }).mockResolvedValueOnce({items:[]});render(<SiteSearchBar siteSlug="demo"/>);fireEvent.change(screen.getByRole('textbox',{name:'Rechercher sur le site'}),{target:{value:'guide'}});fireEvent.click(screen.getByText('Rechercher'));fireEvent.click(await screen.findByText('#aide'));expect(api.searchPublic).toHaveBeenLastCalledWith('demo','guide',undefined,undefined,'aide');expect(screen.getByText('#wiki')).toBeTruthy();});
});
