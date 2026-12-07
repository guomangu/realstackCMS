import React, { type ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({get:vi.fn(),search:vi.fn()}));
vi.mock('@/cms/api/client-base',()=>({cmsGet:api.get,cmsSend:vi.fn()}));
vi.mock('@/cms/studio/form-field',()=>({FormField:(p:{label:string;value:string;onChangeText:(v:string)=>void;onSubmitEditing:()=>void})=><label>{p.label}<input aria-label={p.label} value={p.value} onChange={e=>p.onChangeText(e.target.value)} onKeyDown={p.onSubmitEditing}/></label>}));
vi.mock('@/cms/studio/studio-btn',()=>({StudioBtn:(p:{children:ReactNode;onPress?:()=>void;disabled?:boolean})=><button disabled={p.disabled} onClick={p.onPress}>{p.children}</button>}));
vi.mock('@/components/themed-text',()=>({ThemedText:(p:{children:ReactNode})=><span>{p.children}</span>}));
vi.mock('react-native',()=>({View:(p:{children:ReactNode;testID?:string})=><div data-testid={p.testID}>{p.children}</div>,Pressable:(p:{children:ReactNode})=><div>{p.children}</div>,Platform:{OS:'web'},StyleSheet:{flatten:(v:unknown)=>v}}));
vi.mock('expo-router',()=>({Link:(p:{children:ReactNode;href:string})=><a href={p.href}>{p.children}</a>}));
import { cmsCommunity } from '../src/cms/api/cms-community-client';
import { SiteSearchBar } from '../src/cms/renderer/site-search-bar';
describe('search sorting and public types',()=>{
 beforeEach(()=>{api.get.mockImplementation((path:string)=>path.endsWith('/types')?Promise.resolve({items:[{uid:'article',displayName:'Articles'}]}):api.search());api.search.mockResolvedValue({items:[]});});
 it('loads public types and exposes filter and sort chips',async()=>{render(<SiteSearchBar siteSlug="demo"/>);expect(await screen.findByText('Articles')).toBeTruthy();expect(screen.getByTestId('search-entity-chips')).toBeTruthy();expect(screen.getByTestId('search-sort-chips')).toBeTruthy();fireEvent.change(screen.getByRole('textbox',{name:'Rechercher sur le site'}),{target:{value:'guide'}});fireEvent.click(screen.getByText('Populaires'));await waitFor(()=>expect(api.get).toHaveBeenCalledWith('/api/v1/render/demo/search?q=guide&sort=likes'));expect(screen.getByText('Récents')).toBeTruthy();expect(cmsCommunity.publicTypes).toBeDefined();expect(api.get).toHaveBeenCalledWith('/api/v1/render/demo/types');});
});
