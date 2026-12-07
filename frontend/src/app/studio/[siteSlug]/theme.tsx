import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { cmsTheme } from '@/cms/api/cms-theme-client';
import type { SiteThemeConfig } from '@/cms/types-base';
import { SiteThemeEditor } from '@/cms/studio/theme/site-theme-editor';
import { SiteVariablesEditor } from '@/cms/studio/theme/site-variables-editor';
import { ThemedText } from '@/components/themed-text';
import { ThemeLivePreviewCard } from '@/cms/studio/theme/theme-live-preview-card';
const fallback: SiteThemeConfig = { mode:'dark', colors:{background:'#111827',surface:'#1f2937',text:'#f9fafb',border:'#374151',accent:'#8b5cf6'}, variables:{backgroundImageUrl:'',backgroundVideoUrl:'',logoUrl:'',customVars:{}} };
export default function ThemeScreen() {
 const {siteSlug:raw} = useLocalSearchParams<{siteSlug:string}>(), siteSlug=String(raw ?? '');
 const [config,setConfig]=useState(fallback),[error,setError]=useState('');
 useEffect(()=>{if(!siteSlug)return;let active=true;cmsTheme.get(siteSlug).then(v=>active&&setConfig({...fallback,...v,colors:{...fallback.colors,...v.colors},variables:{...fallback.variables,...v.variables}})).catch(e=>active&&setError(String(e)));return()=>{active=false;};},[siteSlug]);
 const save=async(value:SiteThemeConfig)=>{const saved=await cmsTheme.update(siteSlug,value);setConfig(saved);};
 const configKey=JSON.stringify(config);
 return <ScrollView contentContainerStyle={{padding:18,gap:20}}><ThemedText type="title">Thème & Variables</ThemedText>{error?<ThemedText>{error}</ThemedText>:null}<ThemeLivePreviewCard key={`preview-${configKey}`} config={config} siteSlug={siteSlug}/><SiteThemeEditor key={`theme-${configKey}`} initial={config} onSave={save}/><SiteVariablesEditor key={`vars-${configKey}`} siteSlug={siteSlug} initial={config} onSave={save}/></ScrollView>;
}
