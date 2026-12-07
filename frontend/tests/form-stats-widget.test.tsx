import React, { type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { COMMUNITY_WIDGET_CATALOG, explicitPropsForType, FORM_STATS_WIDGET } from '../src/cms/studio/canvas/community-catalog';
const queryData=vi.hoisted(()=>({data:{name:'Demandes',publishedSubmissions:7}}));
vi.mock('@/cms/hooks/use-cms-query',()=>({useCmsQuery:()=>({data:queryData.data})}));
vi.mock('react-native',()=>({View:(p:{children:ReactNode;testID?:string})=><div data-testid={p.testID}>{p.children}</div>,Platform:{OS:'web'}}));
vi.mock('@/components/themed-text',()=>({ThemedText:(p:{children:ReactNode})=><span>{p.children}</span>}));
import { FormStatsWidget } from '../src/cms/renderer/form-stats-widget';
describe('form stats widget',()=>{
 it('catalogs props and renders published participation stats',()=>{
  expect(COMMUNITY_WIDGET_CATALOG).toContain(FORM_STATS_WIDGET);expect(explicitPropsForType('ui.form_stats')).toEqual(['uid','title']);
  render(<FormStatsWidget siteSlug="demo" uid="contact"/>);expect(screen.getByTestId('form-stats-widget')).toBeTruthy();expect(screen.getByText('Demandes')).toBeTruthy();expect(screen.getByText('7 participation(s)')).toBeTruthy();
 });
});
