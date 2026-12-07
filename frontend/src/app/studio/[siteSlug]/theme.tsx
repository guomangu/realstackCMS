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
 const [config,setConfig]=useState(fallback),[loaded,setLoaded]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{if(!siteSlug)return;let active=true;cmsTheme.get(siteSlug).then(v=>{if(!active)return;setConfig({...fallback,...v,colors:{...fallback.colors,...v.colors},variables:{...fallback.variables,...v.variables}});setLoaded(n=>n+1);}).catch(e=>active&&setError(String(e)));return()=>{active=false;};},[siteSlug]);
 const save=async(value:SiteThemeConfig)=>{setError('');const saved=await cmsTheme.update(siteSlug,value);setConfig(saved);setNotice('Configuration enregistrée.');};
 return <ScrollView contentContainerStyle={{padding:18,gap:20}}><ThemedText type="title">Thème & Variables</ThemedText>{error?<ThemedText>{error}</ThemedText>:null}{notice?<ThemedText testID="theme-save-notice">{notice}</ThemedText>:null}<ThemeLivePreviewCard config={config} siteSlug={siteSlug}/><SiteThemeEditor key={`theme-${loaded}`} initial={config} onSave={save}/><SiteVariablesEditor key={`vars-${loaded}`} siteSlug={siteSlug} initial={config} onSave={save}/></ScrollView>;
}
