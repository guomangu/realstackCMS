import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({trendingFeed:vi.fn()}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{trendingFeed:api.trendingFeed}}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({surface:'#f5f5f5',border:'#999',text:'#111',textSecondary:'#555'})}));
vi.mock('expo-router',()=>({Link:({href,children}: {href:string;children:React.ReactNode})=><a href={href}>{children}</a>}));
import { TrendingFeedWidget } from '../src/cms/renderer/trending-feed-widget';
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('trending feed',()=>{
 it('renders ranked items, pinned markers, likes and public links',async()=>{api.trendingFeed.mockResolvedValue({items:[{id:'p1',title:'Popular',excerpt:'Résumé utile',url:'/articles/popular',author:'alice',likes:12,pinned:true},{id:'p2',title:'En hausse',url:'/wiki/guide',author:'bob',likes:4}]});render(<TrendingFeedWidget siteSlug="demo" entityUid="article" limit={2}/>);expect(await screen.findByText('Popular')).toBeTruthy();expect(screen.getByText('Épinglé')).toBeTruthy();expect(screen.getByText('♥ 12')).toBeTruthy();expect(screen.getByText('@alice')).toBeTruthy();expect(document.querySelector('a[href="/s/demo/articles/popular"]')).toBeTruthy();expect(document.querySelector('a[href="/s/demo/wiki/guide"]')).toBeTruthy();expect(api.trendingFeed).toHaveBeenCalledWith('demo',{entity:'article',limit:2});});
 it('shows a friendly message when trends cannot be loaded',async()=>{api.trendingFeed.mockRejectedValue(new Error('offline'));render(<TrendingFeedWidget siteSlug="demo"/>);expect(await screen.findByText('Tendances indisponibles pour le moment.')).toBeTruthy();});
});
