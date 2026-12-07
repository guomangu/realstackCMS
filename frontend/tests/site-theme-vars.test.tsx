import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SiteThemeConfig } from '../src/cms/types-base';
import { SiteThemeEditor } from '../src/cms/studio/theme/site-theme-editor';
import { SiteVariablesEditor } from '../src/cms/studio/theme/site-variables-editor';
import { SiteBackdrop } from '../src/cms/renderer/site-backdrop';
const { getTheme } = vi.hoisted(() => ({ getTheme: vi.fn() }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('../src/cms/api/cms-theme-client', () => ({ cmsTheme: { get: getTheme, update: vi.fn() } }));
import ThemeScreen from '../src/app/studio/[siteSlug]/theme';
const config: SiteThemeConfig = { mode:'dark',colors:{background:'#111111',surface:'#222222',text:'#ffffff',border:'#333333',accent:'#6633aa'},variables:{backgroundImageUrl:'',backgroundVideoUrl:'',logoUrl:'',customVars:{}} };
afterEach(cleanup);
describe('site theme and variables',()=>{
 it('switches modes and saves custom colors',async()=>{const save=vi.fn().mockResolvedValue(undefined);render(<SiteThemeEditor initial={config} onSave={save}/>);fireEvent.click(screen.getByText('Mi-sombre'));expect(screen.getByText(/✓ Mi-sombre/)).toBeTruthy();fireEvent.click(screen.getByText('Clair'));expect(screen.getByText(/✓ Clair/)).toBeTruthy();fireEvent.change(screen.getByLabelText('Accent'),{target:{value:'#abcdef'}});fireEvent.click(screen.getByText('Enregistrer le thème'));await waitFor(()=>expect(save).toHaveBeenCalledWith(expect.objectContaining({mode:'light',colors:expect.objectContaining({accent:'#abcdef'})})));});
 it('edits custom variables and background video',()=>{const save=vi.fn();render(<SiteVariablesEditor siteSlug="demo" initial={config} onSave={save}/>);fireEvent.click(screen.getByText('+ Variable'));expect(screen.getByDisplayValue('nouvelle-variable')).toBeTruthy();fireEvent.change(screen.getByLabelText('Vidéo de fond du site'),{target:{value:'https://example.test/loop.mp4'}});expect(screen.getByDisplayValue('https://example.test/loop.mp4')).toBeTruthy();});
 it('renders a public video backdrop without blocking interaction',()=>{const {container}=render(<SiteBackdrop theme={{variables:{...config.variables,backgroundVideoUrl:'https://example.test/bg.mp4'}}}/>);expect(container.querySelector('video')?.getAttribute('src')).toBe('https://example.test/bg.mp4');});
 it('hydrates editors when the async theme request resolves', async()=>{
  let resolve!: (value: SiteThemeConfig)=>void;
  getTheme.mockImplementationOnce(()=>new Promise<SiteThemeConfig>(r=>{resolve=r;}));
  render(<ThemeScreen/>);
  expect(screen.getByText(/✓ Sombre/)).toBeTruthy();
  resolve({mode:'dim',colors:{background:'#34343b',surface:'#44444d',text:'#f4f4f5',border:'#666670',accent:'#a78bfa'},variables:{backgroundVideoUrl:'https://cdn.example/hero.mp4',logoUrl:'',customVars:{tagline:'Bienvenue Studio W11'}}});
  await waitFor(()=>expect(screen.getByText(/✓ Mi-sombre/)).toBeTruthy());
  expect(screen.getByDisplayValue('https://cdn.example/hero.mp4')).toBeTruthy();
  expect(screen.getByDisplayValue('tagline')).toBeTruthy();
  expect(screen.getByDisplayValue('Bienvenue Studio W11')).toBeTruthy();
 });
});
