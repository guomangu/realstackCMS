import { useEffect,useState } from 'react';
import { ScrollView,TextInput,Pressable,View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Connector,listAdminConnectors,listAdminImportRuns,runAdminConnector,upsertAdminConnector } from '@/cms/api/cms-connectors-client';
export function ConnectorsPanel({siteSlug}:{siteSlug:string}) {
 const t=useTheme(),[items,I]=useState<Connector[]>([]),[runs,R]=useState<{id:string;status:string}[]>([]),[name,N]=useState(''),[type,Y]=useState('rss');
 const load=()=>{listAdminConnectors(siteSlug).then(x=>I(x.items??[])).catch(()=>{});listAdminImportRuns(siteSlug).then(x=>R(x.items??[])).catch(()=>{});};
 useEffect(()=>{load();},[siteSlug]);
 const btn=(label:string,fn:()=>void)=><Pressable accessibilityRole="button" onPress={fn} style={{padding:9,backgroundColor:t.surface}}><ThemedText>{label}</ThemedText></Pressable>;
 return <ScrollView contentContainerStyle={{padding:16,gap:10}}><ThemedText type="subtitle">Connecteurs</ThemedText><TextInput value={name} onChangeText={N} placeholder="Nom"/><TextInput value={type} onChangeText={Y} placeholder="Type (RSS, webhook…)"/>{btn('Ajouter le connecteur',()=>void upsertAdminConnector(siteSlug,{name,type,enabled:true}).then(load))}{items.map(c=><View key={c.id} style={{gap:5}}><ThemedText>{c.name} · {c.type}</ThemedText>{btn('Synchroniser',()=>void runAdminConnector(siteSlug,c.id).then(load))}</View>)}<ThemedText type="subtitle">Imports récents</ThemedText>{runs.map(x=><ThemedText key={x.id}>{x.id} · {x.status}</ThemedText>)}</ScrollView>;
}
