import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({authorProfile:vi.fn(),cmsGet:vi.fn()}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{authorProfile:api.authorProfile}}));
vi.mock('@/cms/api/client-base',()=>({cmsGet:api.cmsGet,API_BASE_URL:''}));
vi.mock('expo-router',()=>({Link:({href,children}: {href:string;children:React.ReactNode})=><a href={href}>{children}</a>}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
import { AuthorProfileWidget } from '../src/cms/renderer/author-profile-widget';
import { CommentThreadWidget } from '../src/cms/renderer/comment-thread-widget';
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('author profile hygiene',()=>{
 it('renders author contribution and received-like totals with published links',async()=>{api.authorProfile.mockResolvedValue({siteSlug:'demo',handle:'alice',totalDocuments:3,totalLikes:12,items:[{id:'one',entityUid:'articles',slug:'story',title:'Mon histoire',excerpt:'Résumé',url:'/articles/story',likes:12}]});render(<AuthorProfileWidget siteSlug="demo" handle="alice"/>);expect(await screen.findByText('Contributions : 3')).toBeTruthy();expect(screen.getByText("J'aime reçus : 12")).toBeTruthy();expect(document.querySelector('a[href="/s/demo/articles/story"]')).toBeTruthy();});
 it('links non-empty comment authors to their member profile',async()=>{api.cmsGet.mockResolvedValue({items:[{id:'c1',createdAt:'2026-01-01',data:{author:'Alice Doe',body:'Bonjour',postSlug:'story'}}]});render(<CommentThreadWidget siteSlug="demo" postSlug="story"/>);expect(await screen.findByText('Alice Doe')).toBeTruthy();expect(document.querySelector('a[href="/s/demo/membre/Alice%20Doe"]')).toBeTruthy();});
});
