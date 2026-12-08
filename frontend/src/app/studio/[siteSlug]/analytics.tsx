import { useEffect, useState } from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { AnalyticsSummary, getAdminAnalyticsSummary, exportAdminAnalyticsUrl } from '@/cms/api/cms-analytics-client';
import { AnalyticsChart } from '@/cms/studio/analytics-charts';
import { AnalyticsPanel } from '@/cms/studio/analytics-panel';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { cmsComputedFunnels, type ComputedFunnel } from '@/cms/api/cms-computed-funnels-client';
import { GlassSurface } from '@/components/glass-surface';
import { StudioBtn } from '@/cms/studio/studio-btn';
export default function AnalyticsScreen() {
 const {siteSlug}=useLocalSearchParams<{siteSlug:string}>(), theme=useTheme();
 const [range,setRange]=useState('7d'),[data,setData]=useState<AnalyticsSummary|null>(null),[error,setError]=useState(false),[loading,setLoading]=useState(true);
 const [funnels,setFunnels]=useState<ComputedFunnel[]>([]),[funnelName,setFunnelName]=useState(''),[steps,setSteps]=useState('page_view, signup');
 useEffect(()=>{let active=true;getAdminAnalyticsSummary(siteSlug,range).then(x=>active&&setData(x)).catch(()=>active&&setError(true)).finally(()=>active&&setLoading(false));return()=>{active=false;};},[siteSlug,range]);
 useEffect(()=>{let active=true;cmsComputedFunnels.list(siteSlug).then(x=>active&&setFunnels(x.items??[])).catch(()=>{});return()=>{active=false;};},[siteSlug]);
 const createFunnel=async()=>{const name=funnelName.trim();const funnelSteps=steps.split(',').map(step=>step.trim()).filter(Boolean);if(!name||!funnelSteps.length)return;try{await cmsComputedFunnels.create(siteSlug,{name,steps:funnelSteps});setFunnelName('');setFunnels((await cmsComputedFunnels.list(siteSlug)).items??[]);}catch{setError(true);}};
 const ranges=[['24h','24h'],['7j','7d'],['30j','30d']];
 return <ScreenShell title="Statistiques"><View style={{width:'100%',gap:12}}><View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>{ranges.map(([label,value])=><Pressable key={value} onPress={()=>setRange(value)} accessibilityRole="button"><ThemedText>{range===value?`● ${label}`:label}</ThemedText></Pressable>)}</View>{loading?<ThemedText>Chargement…</ThemedText>:error?<ThemedText>Impossible de charger les statistiques.</ThemedText>:!data?<ThemedText>Aucune donnée.</ThemedText>:<><View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>{[['Vues',data.views],['Visiteurs uniques',data.visitors],['Événements',data.events]].map(([k,v])=><View key={String(k)} style={{padding:12,backgroundColor:theme.surface,borderColor:theme.border,borderWidth:1,borderRadius:12}}><ThemedText>{k}</ThemedText><ThemedText type="subtitle">{v??0}</ThemedText></View>)}</View><AnalyticsChart buckets={data.buckets}/><AnalyticsPanel data={data}/><Pressable accessibilityRole="link" onPress={()=>{if(typeof window!=='undefined')window.location.href=exportAdminAnalyticsUrl(siteSlug,range);}}><ThemedText>Exporter CSV</ThemedText></Pressable></>}<GlassSurface style={{padding:12,gap:8}}><ThemedText type="subtitle">Computed funnels</ThemedText><TextInput value={funnelName} onChangeText={setFunnelName} placeholder="Funnel name"/><TextInput value={steps} onChangeText={setSteps} placeholder="Comma-separated event steps"/><StudioBtn onPress={()=>void createFunnel()}><ThemedText>Create funnel</ThemedText></StudioBtn>{funnels.map(funnel=><ThemedText key={funnel.id}>{funnel.name} · {funnel.steps.map((step,index)=>`${step} (${funnel.counts?.[index]??'—'})`).join(' → ')}{funnel.conversionRate!==undefined?` · ${funnel.conversionRate}%`:''}</ThemedText>)}</GlassSurface></View></ScreenShell>;
}
