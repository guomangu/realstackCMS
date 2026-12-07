import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({backlinks:vi.fn(),cmsGet:vi.fn(),submissions:vi.fn(),stats:vi.fn()}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{wikiBacklinks:api.backlinks}}));
vi.mock('@/cms/api/client-base',()=>({cmsGet:api.cmsGet,API_BASE_URL:''}));
vi.mock('@/cms/api/cms-forms-client',()=>({cmsForms:{submissions:api.submissions,stats:api.stats}}));
vi.mock('expo-router',()=>({Link:({href,asChild,children}: {href:string;asChild?:boolean;children:React.ReactElement})=>asChild?React.cloneElement(children as React.ReactElement<Record<string,unknown>>,{href}):<a href={href}>{children}</a>}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
import { WikiBacklinksWidget } from '../src/cms/renderer/wiki-backlinks-widget';
import { FormSubmissionsPanel } from '../src/cms/studio/forms/form-submissions-panel';
import { CommentThreadWidget } from '../src/cms/renderer/comment-thread-widget';
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('wiki backlinks, form stats and comment mentions',()=>{
 it('renders backlink totals and linked pages',async()=>{api.backlinks.mockResolvedValue({total:1,items:[{id:'one',title:'Page liée',url:'/wiki/linked'}]});render(<WikiBacklinksWidget siteSlug="demo" slug="guide"/>);expect(await screen.findByText('Page liée')).toBeTruthy();expect(screen.getByText('1')).toBeTruthy();expect(document.querySelector('a[href="/s/demo/wiki/linked"]')).toBeTruthy();});
 it('shows total, published, pending and numeric form averages',async()=>{api.submissions.mockResolvedValue({items:[]});api.stats.mockResolvedValue({totalSubmissions:9,byModerationStatus:{published:5,pending:3},numericFields:{score:{count:2,sum:8.5,avg:4.25,min:4,max:4.5}}});render(<FormSubmissionsPanel siteSlug="demo" formUid="contact"/>);expect(await screen.findByText('Total : 9')).toBeTruthy();expect(screen.getByText('Publiés : 5')).toBeTruthy();expect(screen.getByText('En attente : 3')).toBeTruthy();expect(screen.getByText('Moyenne score : 4.25')).toBeTruthy();});
 it('links @handles and #tags in comment text',async()=>{api.cmsGet.mockResolvedValue({items:[{id:'c',data:{body:'Salut @alice, lire #guide'}}]});render(<CommentThreadWidget siteSlug="demo"/>);expect(await screen.findByText('Salut')).toBeTruthy();expect(document.querySelector('a[href="/s/demo/membre/alice"]')).toBeTruthy();expect(document.querySelector('a[href="/s/demo?tag=guide"]')).toBeTruthy();});
});
