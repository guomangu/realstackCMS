import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { cmsTheme } from '@/cms/api/cms-theme-client';
import type { SiteThemeConfig } from '@/cms/types-base';
import { SiteThemeEditor } from '@/cms/studio/theme/site-theme-editor';
import { SiteVariablesEditor } from '@/cms/studio/theme/site-variables-editor';
import { ThemedText } from '@/components/themed-text';
import { ThemeLivePreviewCard } from '@/cms/studio/theme/theme-live-preview-card';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { craftTokens } from '@/constants/craft-tokens';
const fallback: SiteThemeConfig = { mode:'dark', colors:{background:'#111827',surface:'#1f2937',text:'#f9fafb',border:'#374151',accent:'#8b5cf6'}, variables:{backgroundImageUrl:'',backgroundVideoUrl:'',logoUrl:'',customVars:{}} };
export const THEME_PRESETS: { name: string; patch: Partial<SiteThemeConfig> }[] = [
 { name:'Social Dark', patch:{mode:'dark',colors:{...fallback.colors,background:'#111827',surface:'#1f2937',text:'#f9fafb',accent:'#ec4899'}} },
 { name:'Wiki Light', patch:{mode:'light',colors:{...fallback.colors,background:'#ffffff',surface:'#f8fafc',text:'#172033',border:'#cbd5e1',accent:'#2563eb'}} },
 { name:'Studio Dim', patch:{mode:'dim',colors:{...fallback.colors,background:'#27272a',surface:'#3f3f46',text:'#e4e4e7',border:'#52525b',accent:'#a78bfa'}} },
];
export default function ThemeScreen() {
 const {siteSlug:raw} = useLocalSearchParams<{siteSlug:string}>(), siteSlug=String(raw ?? '');
 const [config,setConfig]=useState(fallback),[loaded,setLoaded]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState(''),[exportJson,setExportJson]=useState('');
 const [health,setHealth]=useState<Awaited<ReturnType<typeof cmsTheme.siteHealth>>|null>(null);
 useEffect(()=>{if(!siteSlug)return;let active=true;cmsTheme.get(siteSlug).then(v=>{if(!active)return;setConfig({...fallback,...v,colors:{...fallback.colors,...v.colors},variables:{...fallback.variables,...v.variables}});setLoaded(n=>n+1);}).catch(e=>active&&setError(String(e)));if(typeof cmsTheme.siteHealth==='function')cmsTheme.siteHealth(siteSlug).then(value=>active&&setHealth(value)).catch(()=>active&&setHealth(null));return()=>{active=false;};},[siteSlug]);
 const save=async(value:Partial<SiteThemeConfig>)=>{setError('');try{const saved=await cmsTheme.update(siteSlug,value);setConfig(saved);setNotice('Configuration enregistrée.');}catch(e){setError(e instanceof Error?e.message:'Enregistrement impossible.');}};
 const exportPreset=async()=>{try{setExportJson(JSON.stringify(await cmsTheme.exportPreset(siteSlug),null,2));}catch(e){setError(e instanceof Error?e.message:'Export du preset impossible.');}};
 const wcagAA=health?.checks.wcagAA??false;
 return <ScreenShell title="Thème & Variables"><ThemedText type="title">Thème & Variables</ThemedText>{loaded===0&&!error?<ThemedText>Chargement de la configuration du thème…</ThemedText>:null}{error?<ThemedText>{error}</ThemedText>:null}{notice?<ThemedText testID="theme-save-notice">{notice}</ThemedText>:null}<ThemeLivePreviewCard config={config} siteSlug={siteSlug}/><View testID="site-health-card" style={{gap:6,padding:12,borderWidth:1,borderColor:craftTokens.border,backgroundColor:craftTokens.card}}><ThemedText type="subtitle">Santé du site</ThemedText><ThemedText>Pages publiées : {health?.checks.publishedPagesCount??0}</ThemedText><ThemedText>Formulaires : {health?.checks.formsCount??0}</ThemedText><ThemedText>Documents publiés : {health?.checks.publishedDocsCount??0}</ThemedText><ThemedText>{wcagAA?'✓ WCAG AA':'⚠ WCAG AA à vérifier'}</ThemedText></View><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{THEME_PRESETS.map(preset=><StudioBtn key={preset.name} onPress={()=>void save(preset.patch)}><ThemedText>{preset.name}</ThemedText></StudioBtn>)}<StudioBtn testID="theme-export-json-btn" onPress={()=>void exportPreset()}><ThemedText>Exporter preset JSON</ThemedText></StudioBtn></View>{exportJson?<ThemedText testID="theme-export-output">{exportJson}</ThemedText>:null}<SiteThemeEditor key={`theme-${loaded}`} initial={config} onSave={save}/><SiteVariablesEditor key={`vars-${loaded}`} siteSlug={siteSlug} initial={config} onSave={save}/></ScreenShell>;
}
