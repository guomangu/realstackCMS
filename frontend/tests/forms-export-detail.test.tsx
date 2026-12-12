import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormSubmissionsPanel } from '../src/cms/studio/forms/form-submissions-panel';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
const api=vi.hoisted(()=>{Object.assign(globalThis,{__DEV__:false});return {exportSubmissions:vi.fn(),submissions:vi.fn(),postState:vi.fn(),like:vi.fn(),unlike:vi.fn(),listBookmarks:vi.fn()};});
vi.mock('@/cms/api/cms-forms-client',()=>({cmsForms:{exportSubmissions:api.exportSubmissions,submissions:api.submissions}}));
vi.mock('@/cms/api/cms-social-interactions-client',()=>({cmsSocialInteractions:{postState:api.postState,like:api.like,unlike:api.unlike},readVisitorJwt:(siteSlug:string)=>sessionStorage.getItem(`rs:visitor-jwt:${siteSlug}`),VISITOR_SESSION_CHANGED_EVENT:'rs:visitor-session-changed'}));
vi.mock('@/cms/api/cms-bookmarks-client',()=>({cmsBookmarks:{list:api.listBookmarks}}));
vi.mock('expo-router',()=>({Link:'a'}));
vi.mock('@/cms/studio/forms/form-embed-widget',()=>({FormEmbedWidget:()=>null}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('submission export and detail reactions',()=>{
 it('exports the current form submissions as CSV',async()=>{api.submissions.mockResolvedValue({items:[]});api.exportSubmissions.mockResolvedValue('id,name\n1,Ada');Object.defineProperty(URL,'createObjectURL',{configurable:true,value:vi.fn(()=> 'blob:test')});Object.defineProperty(URL,'revokeObjectURL',{configurable:true,value:vi.fn()});render(<FormSubmissionsPanel siteSlug="demo" formUid="contact"/>);fireEvent.click(screen.getByText('Exporter CSV'));await screen.findByText('Export CSV prêt.');expect(api.exportSubmissions).toHaveBeenCalledWith('demo','contact','csv',undefined);});
 it('binds persistent reaction identity and count from route_entity on detail pages',async()=>{sessionStorage.setItem('rs:visitor-jwt:demo','visitor-token');api.postState.mockResolvedValue({likes:7,likedByMe:false,commentsCount:0});api.like.mockResolvedValue({liked:true,likes:8,commentsCount:0});api.listBookmarks.mockResolvedValue({items:[]});const tree={id:'r',type:'ui.reaction_bar',props:{docId:{source:'data',path:'route_entity.id'},entityUid:{source:'data',path:'route_entity.entityUid'},likes:{source:'data',path:'route_entity.likes'}}};const routeEntity={id:'post-7',entityUid:'posts',likes:7,data:{likes:7},slug:'guide'};render(<CanvasRenderer nodes={[tree]} siteSlug="demo" data={[{route_entity:routeEntity}]}/>);const button=await screen.findByTestId('social-like-posts-post-7');expect(button.textContent).toContain("J'aime (7)");await waitFor(()=>expect(api.postState).toHaveBeenCalledWith('demo','posts','post-7','visitor-token'));fireEvent.click(button);await waitFor(()=>expect(api.like).toHaveBeenCalledWith('demo','posts','post-7','visitor-token'));expect(await screen.findByText(/J'aime \(8\)/)).toBeTruthy();});
});
