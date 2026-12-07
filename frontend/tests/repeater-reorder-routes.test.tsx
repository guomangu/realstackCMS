import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const api=vi.hoisted(()=>({getPublic:vi.fn(),reorder:vi.fn()}));
vi.mock('@/cms/api/cms-forms-client',()=>({cmsForms:{getPublic:api.getPublic,reorder:api.reorder}}));
vi.mock('expo-router',()=>({useLocalSearchParams:()=>({siteSlug:'demo'})}));
vi.mock('@/cms/studio/forms/form-runtime-logic',()=>({computeFormValues:(_fields:unknown[],data:Record<string,unknown>)=>Object.keys(data).length?data:{rows:[{name:'Alpha'},{name:'Bravo'}]},evalFormCondition:()=>true}));
vi.mock('@/cms/studio/form-field',()=>({FormField:({label,value}: {label:string;value:string})=><label>{label}<input aria-label={label} value={value}/></label>}));
vi.mock('@/cms/studio/studio-btn',()=>({StudioBtn:({children,onPress,accessibilityLabel,disabled}: {children:React.ReactNode;onPress?:()=>void;accessibilityLabel?:string;disabled?:boolean})=><button aria-label={accessibilityLabel} disabled={disabled} onClick={onPress}>{children}</button>}));
import { FormEmbedWidget } from '../src/cms/studio/forms/form-embed-widget';
import { resolveEffectiveThemeColors, syncDocumentThemeVars } from '../src/cms/renderer/theme-mode-switcher';
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('repeater reorder and public theme synchronization',()=>{
 it('reorders repeater rows with bounded up/down controls',async()=>{api.getPublic.mockResolvedValue({id:'f',siteId:'s',uid:'f',name:'F',entityUid:null,status:'published',createdAt:'',fields:[{name:'rows',label:'Lignes',type:'repeater',subFields:[{name:'name',label:'Nom',type:'text'}]}]});render(<FormEmbedWidget siteSlug="demo" formUid="f"/>);await screen.findByDisplayValue('Alpha');fireEvent.click(screen.getAllByLabelText('Monter la ligne')[1]);await waitFor(()=>expect(screen.getAllByRole('textbox').map(input=>(input as HTMLInputElement).value)).toEqual(['Bravo','Alpha']));fireEvent.click(screen.getAllByLabelText('Descendre la ligne')[0]);await waitFor(()=>expect(screen.getAllByRole('textbox').map(input=>(input as HTMLInputElement).value)).toEqual(['Alpha','Bravo']));});
 it('preserves custom colors for the configured mode and accent on another mode',()=>{const siteTheme={mode:'dark',colors:{background:'#010101',surface:'#020202',text:'#030303',border:'#040404',accent:'#050505'}} as never;expect(resolveEffectiveThemeColors('dark',siteTheme)).toMatchObject({background:'#010101',text:'#030303',border:'#040404'});expect(resolveEffectiveThemeColors('light',siteTheme)).toMatchObject({background:'#f8fafc',accent:'#050505'});});
 it('syncs public color tokens to document CSS variables',()=>{syncDocumentThemeVars({background:'#111',surface:'#222',text:'#333',border:'#444',accent:'#555'});expect(['--rs-bg','--rs-surface','--rs-text','--rs-border','--rs-accent'].map(key=>document.documentElement.style.getPropertyValue(key))).toEqual(['#111','#222','#333','#444','#555']);});
});
