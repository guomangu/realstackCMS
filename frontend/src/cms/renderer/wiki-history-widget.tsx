import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { ThemedText } from '@/components/themed-text';
type Revision = { id?: string; version?: number; createdAt?: string; publishedAt?: string; summary?: string; data?: Record<string, unknown> };
export function WikiHistoryWidget({siteSlug,slug,entityUid,title}:{siteSlug:string;slug:string;entityUid?:string;title?:string}) {
 const [items,setItems]=useState<Revision[]>([]);
 useEffect(()=>{let active=true;cmsCommunity.wikiHistory(siteSlug,slug,entityUid).then(result=>active&&setItems(result.items??result.revisions??[])).catch(()=>active&&setItems([]));return()=>{active=false;};},[siteSlug,slug,entityUid]);
 return <View style={{gap:10}}><ThemedText type="subtitle">{title||'Historique du Wiki'}</ThemedText>{items.length?items.map((item,index)=><View key={item.id??index} style={StyleSheet.flatten([{padding:10,borderWidth:1,borderRadius:8,gap:4}])}><ThemedText type="smallBold">v{item.version??index+1} · {formatDate(item.publishedAt??item.createdAt)}</ThemedText><ThemedText>{item.summary??String(item.data?.summary??'Modification publiée')}</ThemedText></View>):<ThemedText>Aucune révision publiée.</ThemedText>}</View>;
}
function formatDate(value?:string):string { if(!value)return 'Date inconnue';const date=new Date(value);return Number.isNaN(date.getTime())?'Date inconnue':new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(date); }
