import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from './studio-btn';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsProjectConfig } from '@/cms/api/cms-project-config-client';

type Change={action?:string;section?:string;uid?:string;name?:string};
export function ProjectConfigSync({siteSlug}:{siteSlug:string}) {
  const [snapshot,setSnapshot]=useState<unknown>(null),[diff,setDiff]=useState<unknown>(null),[message,setMessage]=useState('');
  const config=useCmsQuery(useCallback((signal:AbortSignal)=>cmsProjectConfig.get(siteSlug,signal),[siteSlug]),`project-config:${siteSlug}`);
  const response=config.data as (Record<string,unknown>&{config?:unknown;snapshot?:unknown})|null;
  const liveConfig=response&&Object.prototype.hasOwnProperty.call(response,'snapshot')?response.snapshot:response&&Object.prototype.hasOwnProperty.call(response,'config')?response.config:response;
  const selectedConfig=snapshot??liveConfig;
  const capture=()=>{if(liveConfig){setSnapshot(liveConfig);setMessage('Snapshot de configuration prêt à exporter.')}};
  const preview=async()=>{if(!selectedConfig)return;try{setDiff(await cmsProjectConfig.diff(siteSlug,selectedConfig));setMessage('Diff prêt à examiner.')}catch(e){setMessage(e instanceof Error?e.message:'Diff indisponible.')}};
  const apply=async()=>{if(!selectedConfig)return;try{await cmsProjectConfig.apply(siteSlug,selectedConfig);setMessage('Configuration appliquée.');config.reload()}catch(e){setMessage(e instanceof Error?e.message:'Synchronisation impossible.')}};
  const root=((diff as {diff?:unknown})?.diff??diff) as Record<string,unknown>|null;
  const entries=Array.isArray(root?.entries)?root.entries as Change[]:[];
  const groups:[string,string[]][]=[['Ajoutés',['add','create','added']],['Modifiés',['change','update','changed']],['Supprimés',['delete','remove','removed']]];
  return <GlassSurface style={{padding:16,borderWidth:1,borderRadius:12,gap:10}}><ThemedText type="subtitle">Diff et synchronisation de configuration</ThemedText>{config.loading?<ThemedText>Chargement de la configuration…</ThemedText>:null}{config.error?<ThemedText accessibilityRole="alert">{config.error}</ThemedText>:null}<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><StudioBtn disabled={!liveConfig} onPress={capture}><ThemedText>Exporter le snapshot</ThemedText></StudioBtn><StudioBtn disabled={!selectedConfig} onPress={()=>void preview()}><ThemedText>Prévisualiser le diff</ThemedText></StudioBtn><StudioBtn disabled={!selectedConfig} variant="primary" onPress={()=>void apply()}><ThemedText>Appliquer la configuration</ThemedText></StudioBtn></View>
    {message?<ThemedText accessibilityRole="alert">{message}</ThemedText>:null}{groups.map(([label,actions])=>{const key=label==='Ajoutés'?'added':label==='Modifiés'?'changed':'removed';const direct=Array.isArray(root?.[key])?root?.[key] as Change[]:entries.filter(item=>actions.includes((item.action??'').toLowerCase()));return <View key={label}><ThemedText type="smallBold">{label} · {direct.length}</ThemedText>{direct.map((item,index)=><ThemedText key={`${item.uid??item.name??index}`}>{item.section??'Configuration'} / {item.uid??item.name??'Élément'}</ThemedText>)}</View>})}
    {snapshot?<ThemedText selectable accessibilityLabel="Snapshot exporté">{JSON.stringify(snapshot).slice(0,1200)}</ThemedText>:null}
  </GlassSurface>;
}
