import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('@/hooks/use-theme',()=>({useTheme:()=>({text:'#111',textSecondary:'#777',glass:'#fff',glassBorder:'#ddd',danger:'#f00'})}));
vi.mock('@/components/themed-text',()=>({ThemedText:({children}: {children:React.ReactNode})=><span>{children}</span>}));
vi.mock('@/cms/studio/studio-btn',()=>({StudioBtn:({children,onPress,accessibilityRole,accessibilityState}: {children:React.ReactNode;onPress?:()=>void;accessibilityRole?:string;accessibilityState?:{checked?:boolean}})=><button role={accessibilityRole} aria-checked={accessibilityState?.checked} onClick={onPress}>{children}</button>}));
vi.mock('@/cms/studio/form-field',()=>({FormField:({label,value}: {label:string;value:string})=><label>{label}<input aria-label={label} value={value}/></label>}));
import { ThemeLivePreviewCard } from '../src/cms/studio/theme/theme-live-preview-card';
import { SiteThemeEditor } from '../src/cms/studio/theme/site-theme-editor';
import type { SiteThemeConfig } from '../src/cms/types-base';
afterEach(cleanup);
const config:SiteThemeConfig={mode:'dim',colors:{background:'#111111',surface:'#222222',text:'#eeeeee',border:'#333333',accent:'#aa00ff'},variables:{backgroundImageUrl:'wall.jpg',backgroundVideoUrl:'loop.mp4',logoUrl:'',customVars:{slogan:'Créer mieux'}}};
describe('theme preview and visitor preference',()=>{
 it('previews custom swatches, active backdrop and interpolated variables',()=>{render(<ThemeLivePreviewCard config={config} siteSlug="demo"/>);expect(screen.getByTestId('theme-live-preview')).toBeTruthy();expect(screen.getByText('Mi-sombre')).toBeTruthy();expect(screen.getByText('Fond · #111111')).toBeTruthy();expect(screen.getByText('Bordure · #333333')).toBeTruthy();expect(screen.getByText('Vidéo de fond active')).toBeTruthy();expect(screen.getByText('Créer mieux')).toBeTruthy();});
 it('toggles visitor mode switching permission',()=>{render(<SiteThemeEditor initial={config} onSave={vi.fn().mockResolvedValue(undefined)}/>);const toggle=screen.getByRole('checkbox');expect(toggle.getAttribute('aria-checked')).toBe('true');fireEvent.click(toggle);expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('false');});
});
