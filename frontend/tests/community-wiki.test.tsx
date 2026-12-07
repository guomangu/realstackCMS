import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({reactDocument:vi.fn(),wikiToc:vi.fn(),createSite:vi.fn(),applyRecipe:vi.fn()}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{reactDocument:api.reactDocument,wikiToc:api.wikiToc}}));
vi.mock('@/cms/api/cms-admin-client',()=>({cmsAdmin:{createSite:api.createSite}}));
vi.mock('@/cms/api/cms-canvas-client',()=>({cmsCanvas:{applyRecipe:api.applyRecipe}}));
vi.mock('expo-image',()=>({Image:'img'}));
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({textSecondary:'#777',danger:'#f00'})}));
vi.mock('expo-router',()=>({Link:({href,asChild,children}: {href:string;asChild?:boolean;children:React.ReactElement})=>asChild?React.cloneElement(children as React.ReactElement<Record<string,unknown>>,{href}):<a href={href}>{children}</a>,useRouter:()=>({push:vi.fn()})}));
import { ReactionBarWidget, WikiTocWidget } from '../src/cms/renderer/community-widgets';
import { TemplatePicker } from '../src/cms/studio/template-picker';
import { PageRenderer } from '../src/cms/renderer/page-renderer';
import type { RenderedPage } from '../src/cms/types';
afterEach(cleanup);
describe('community and wiki widgets',()=>{
 it('increments likes optimistically',async()=>{api.reactDocument.mockResolvedValue({ok:true,likes:3,reactions:{like:3}});render(<ReactionBarWidget siteSlug="demo" entityUid="post" docId="p1" count={2}/>);fireEvent.click(screen.getByText("👍 J'aime (2)"));await screen.findByText("👍 J'aime (3)");expect(api.reactDocument).toHaveBeenCalledWith('demo','post','p1','like',1);});
 it('shows wiki navigation links from the render API section contract',async()=>{api.wikiToc.mockResolvedValue({sections:[{slug:'guides',name:'Guides',items:[{slug:'intro',title:'Introduction'}]}]});render(<WikiTocWidget siteSlug="demo"/>);const link=await screen.findByRole('link',{name:'Introduction'});expect(link.getAttribute('href')).toBe('/s/demo/wiki/intro');});
 it('renders the exact social and wiki recipe tree including backdrop and header without DOM style errors',()=>{
  api.wikiToc.mockResolvedValue({sections:[{slug:'guides',name:'Guides',items:[{slug:'intro',title:'Introduction'}]}]});
  const renderRecipe=(slug:string,entity:string)=>({site:{slug,name:slug,domain:null,defaultLocale:'fr',locales:['fr'],localeFallback:{},themeTokens:{},navigation:[{label:'Accueil',path:'/'}],seoDefaults:{},status:'published'},path:'/',page:null,entity:null,routeParams:{},views:[],viewsData:{},cardTemplates:[],seo:{},etag:'recipe',siteTheme:{mode:'dark',colors:{background:'#0f172a',surface:'#1e293b',text:'#fff',border:'#334155',accent:'#6366f1'},variables:{backgroundVideoUrl:'https://example.test/hero.mp4',customVars:{}}},globalRegions:[{name:'header',tree:[{id:'badge',type:'ui.badge_chip',props:{text:'Community header'}}]}],resolvedTree:[{id:'carousel',type:'HorizontalCarousel',slots:{items:[{id:'query',type:'VisualQueryList',loopItems:[{id:'doc-1',title:'Welcome',body:'Sample',url:`/${entity}/welcome`}],slots:{items:[{id:'card',type:'ContentCard',props:{title:{source:'loop_item',path:'title'},summary:{source:'loop_item',path:'body'},href:{source:'loop_item',path:'url'}}}]}}]}},...(entity==='wiki-page'?[{id:'toc',type:'ui.wiki_toc'}]:[])]} as unknown as RenderedPage);
  const {container,rerender}=render(<PageRenderer rendered={renderRecipe('social','post')}/>);rerender(<PageRenderer rendered={renderRecipe('wiki','wiki-page')}/>);
  expect(container.querySelector('video')?.getAttribute('src')).toBe('https://example.test/hero.mp4');expect(screen.getAllByText('Community header').length).toBeGreaterThan(0);expect(screen.getAllByText('Welcome').length).toBeGreaterThan(0);
 });
 it('offers social and wiki one-click recipes',async()=>{api.createSite.mockImplementation(async(body:{slug:string;name:string})=>({slug:body.slug}));api.applyRecipe.mockResolvedValue({});const created=vi.fn();render(<TemplatePicker onCreated={created}/>);fireEvent.click(screen.getByText('Réseau Social'));await waitFor(()=>expect(created).toHaveBeenCalledTimes(1));await waitFor(()=>expect(api.applyRecipe).toHaveBeenCalledWith(expect.any(String),'social-community'));fireEvent.click(screen.getByText('Wiki Collaboratif'));await waitFor(()=>expect(created).toHaveBeenCalledTimes(2));await waitFor(()=>expect(api.applyRecipe).toHaveBeenCalledWith(expect.any(String),'wiki-knowledge'));});
});
