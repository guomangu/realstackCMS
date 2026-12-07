import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { AnalyticsSummary, getAdminAnalyticsSummary, exportAdminAnalyticsUrl } from '@/cms/api/cms-analytics-client';
import { AnalyticsChart } from '@/cms/studio/analytics-charts';
import { AnalyticsPanel } from '@/cms/studio/analytics-panel';
export default function AnalyticsScreen() {
 const {siteSlug}=useLocalSearchParams<{siteSlug:string}>(), theme=useTheme();
 const [range,setRange]=useState('7d'),[data,setData]=useState<AnalyticsSummary|null>(null),[error,setError]=useState(false),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;getAdminAnalyticsSummary(siteSlug,range).then(x=>active&&setData(x)).catch(()=>active&&setError(true)).finally(()=>active&&setLoading(false));return()=>{active=false;};},[siteSlug,range]);
 const ranges=[['24h','24h'],['7j','7d'],['30j','30d']];
 return <ScrollView style={{flex:1,backgroundColor:theme.background}} contentContainerStyle={{padding:20,gap:12}}><ThemedText type="title">Statistiques</ThemedText><View style={{flexDirection:'row',gap:8}}>{ranges.map(([label,value])=><Pressable key={value} onPress={()=>setRange(value)} accessibilityRole="button"><ThemedText>{range===value?`● ${label}`:label}</ThemedText></Pressable>)}</View>{loading?<ThemedText>Chargement…</ThemedText>:error?<ThemedText>Impossible de charger les statistiques.</ThemedText>:!data?<ThemedText>Aucune donnée.</ThemedText>:<><View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>{[['Vues',data.views],['Visiteurs uniques',data.visitors],['Événements',data.events]].map(([k,v])=><View key={String(k)} style={{padding:12,backgroundColor:theme.surface,borderRadius:8}}><ThemedText>{k}</ThemedText><ThemedText type="subtitle">{v??0}</ThemedText></View>)}</View><AnalyticsChart buckets={data.buckets}/><AnalyticsPanel data={data}/><Pressable accessibilityRole="link" onPress={()=>{if(typeof window!=='undefined')window.location.href=exportAdminAnalyticsUrl(siteSlug,range);}}><ThemedText>Exporter CSV</ThemedText></Pressable></>}</ScrollView>;
}
