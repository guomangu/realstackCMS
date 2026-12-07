import { beforeEach, describe, expect, it, vi } from 'vitest';
import React, { type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { FormsDirectoryWidget } from '../src/cms/renderer/forms-directory-widget';
import { COMMUNITY_WIDGET_CATALOG, explicitPropsForType, FORMS_DIRECTORY_WIDGET } from '../src/cms/studio/canvas/community-catalog';
const api=vi.hoisted(()=>({items:[] as {uid:string;name:string;description?:string;fieldCount:number;stepsCount?:number}[]}));
vi.mock('react-native',()=>({View:(p:{children:ReactNode;testID?:string})=><div data-testid={p.testID}>{p.children}</div>,Platform:{OS:'web'}}));
vi.mock('@/components/themed-text',()=>({ThemedText:(p:{children:ReactNode})=><span>{p.children}</span>}));
vi.mock('@/cms/hooks/use-cms-query',()=>({useCmsQuery:()=>({data:{items:api.items}})}));
describe('forms directory',()=>{
 beforeEach(()=>{api.items=[];});
 it('catalogs explicit props',()=>{expect(COMMUNITY_WIDGET_CATALOG).toContainEqual(FORMS_DIRECTORY_WIDGET);expect(explicitPropsForType('ui.forms_directory')).toEqual(['title','limit']);});
 it('renders forms and empty state',()=>{api.items=[{uid:'contact',name:'Contact',description:'Nous écrire',fieldCount:3,stepsCount:2}];const view=render(<FormsDirectoryWidget siteSlug="demo" />);expect(screen.getByText('Contact')).toBeTruthy();expect(screen.getByText('Nous écrire')).toBeTruthy();expect(screen.getByText('3 champ(s) · 2 étape(s)')).toBeTruthy();view.unmount();api.items=[];render(<FormsDirectoryWidget siteSlug="demo" />);expect(screen.getByText('Aucun formulaire publié.')).toBeTruthy();});
});
