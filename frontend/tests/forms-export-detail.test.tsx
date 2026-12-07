import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>{Object.assign(globalThis,{__DEV__:false});return {exportSubmissions:vi.fn(),submissions:vi.fn(),reactDocument:vi.fn()};});
vi.mock('@/cms/api/cms-forms-client',()=>({cmsForms:{exportSubmissions:api.exportSubmissions,submissions:api.submissions}}));
vi.mock('@/cms/api/cms-community-client',()=>({cmsCommunity:{reactDocument:api.reactDocument}}));
vi.mock('expo-router',()=>({Link:'a'}));
vi.mock('@/cms/studio/forms/form-embed-widget',()=>({FormEmbedWidget:()=>null}));
import { FormSubmissionsPanel } from '../src/cms/studio/forms/form-submissions-panel';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('submission export and detail reactions',()=>{
 it('exports the current form submissions as CSV',async()=>{api.submissions.mockResolvedValue({items:[]});api.exportSubmissions.mockResolvedValue('id,name\n1,Ada');Object.defineProperty(URL,'createObjectURL',{configurable:true,value:vi.fn(()=> 'blob:test')});Object.defineProperty(URL,'revokeObjectURL',{configurable:true,value:vi.fn()});render(<FormSubmissionsPanel siteSlug="demo" formUid="contact"/>);fireEvent.click(screen.getByText('Exporter CSV'));await screen.findByText('Export CSV prêt.');expect(api.exportSubmissions).toHaveBeenCalledWith('demo','contact','csv',undefined);});
 it('binds reaction identity and likes from route_entity on detail pages',async()=>{api.reactDocument.mockResolvedValue({likes:8,reactions:{like:8}});const tree={id:'r',type:'ui.reaction_bar',props:{docId:{source:'data',path:'route_entity.id'},entityUid:{source:'data',path:'route_entity.entityUid'},likes:{source:'data',path:'route_entity.likes'}}};const routeEntity={id:'post-7',entityUid:'posts',likes:7,data:{likes:7},slug:'guide'};render(<CanvasRenderer nodes={[tree]} siteSlug="demo" data={[{route_entity:routeEntity}]}/>);expect(screen.getByText("👍 J'aime (7)")).toBeTruthy();fireEvent.click(screen.getByText("👍 J'aime (7)"));await waitFor(()=>expect(api.reactDocument).toHaveBeenCalledWith('demo','posts','post-7','like',1));});
});
