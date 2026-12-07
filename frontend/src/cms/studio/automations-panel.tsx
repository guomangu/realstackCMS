import { useEffect,useState } from 'react';
import { ScrollView,TextInput,Pressable,View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Automation,listAdminAutomationLogs,listAdminAutomations,toggleAdminAutomation,triggerAdminAutomationTest,upsertAdminAutomation } from '@/cms/api/cms-automations-client';
export function AutomationsPanel({siteSlug}:{siteSlug:string}) {
 const t=useTheme(),[items,I]=useState<Automation[]>([]),[logs,L]=useState<{id:string;status:string;message?:string}[]>([]),[name,N]=useState(''),[trigger,T]=useState('content.created');
 const load=()=>{listAdminAutomations(siteSlug).then(x=>I(x.items??[])).catch(()=>{});listAdminAutomationLogs(siteSlug).then(x=>L(x.items??[])).catch(()=>{});};
 useEffect(()=>{load();},[siteSlug]);
 const btn=(label:string,fn:()=>void)=><Pressable accessibilityRole="button" onPress={fn} style={{padding:9,backgroundColor:t.surface}}><ThemedText>{label}</ThemedText></Pressable>;
 return <ScrollView contentContainerStyle={{padding:16,gap:10}}><ThemedText type="subtitle">Nouvelle automatisation</ThemedText><TextInput value={name} onChangeText={N} placeholder="Nom"/><TextInput value={trigger} onChangeText={T} placeholder="Événement déclencheur"/>{btn('Créer',()=>void upsertAdminAutomation(siteSlug,{name,trigger,enabled:true}).then(load))}{items.map(a=><View key={a.id} style={{gap:5}}><ThemedText>{a.name} · {a.trigger} · {a.enabled?'active':'inactive'}</ThemedText>{btn(a.enabled?'Désactiver':'Activer',()=>void toggleAdminAutomation(siteSlug,a.id,!a.enabled).then(load))}{btn('Tester',()=>void triggerAdminAutomationTest(siteSlug,a.id).then(load))}</View>)}<ThemedText type="subtitle">Journal des exécutions</ThemedText>{logs.map(x=><ThemedText key={x.id}>{x.status} · {x.message??x.id}</ThemedText>)}</ScrollView>;
}
