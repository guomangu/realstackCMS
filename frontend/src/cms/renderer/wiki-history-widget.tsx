import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
type Revision = { id?: string; version?: number; createdAt?: string; publishedAt?: string; summary?: string; data?: Record<string, unknown>; diff?: { changedFields: string[]; preview: Record<string, { before?: string; after?: string }> } };
export function WikiHistoryWidget({siteSlug,slug,entityUid,title}:{siteSlug:string;slug:string;entityUid?:string;title?:string}) {
 const [items,setItems]=useState<Revision[]>([]),[open,setOpen]=useState<string[]>([]);
 useEffect(()=>{let active=true;cmsCommunity.wikiHistory(siteSlug,slug,entityUid).then(result=>active&&setItems(result.items??result.revisions??[])).catch(()=>active&&setItems([]));return()=>{active=false;};},[siteSlug,slug,entityUid]);
 const toggle=(id:string)=>setOpen(value=>value.includes(id)?value.filter(key=>key!==id):[...value,id]);
 return <View style={{gap:10}}><ThemedText type="subtitle">{title||'Historique du Wiki'}</ThemedText>{items.length?items.map((item,index)=>{const id=item.id??String(item.version??index),expanded=open.includes(id);return <View key={id} style={StyleSheet.flatten([{padding:10,borderWidth:1,borderRadius:8,gap:4}])}><ThemedText type="smallBold">v{item.version??index+1} · {formatDate(item.publishedAt??item.createdAt)}</ThemedText><ThemedText>{item.summary??String(item.data?.summary??'Modification publiée')}</ThemedText>{item.diff?.changedFields.length?<><StudioBtn accessibilityState={{expanded}} onPress={()=>toggle(id)}><ThemedText>{expanded?'Masquer les changements':'Voir les changements'}</ThemedText></StudioBtn>{expanded?item.diff.changedFields.map(field=><View key={field} style={{gap:2}}><ThemedText type="smallBold">{field}</ThemedText><ThemedText>Avant : {item.diff?.preview[field]?.before??'—'}</ThemedText><ThemedText>Après : {item.diff?.preview[field]?.after??'—'}</ThemedText></View>):null}</>:null}</View>;}):<ThemedText>Aucune révision publiée.</ThemedText>}</View>;
}
function formatDate(value?:string):string { if(!value)return 'Date inconnue';const date=new Date(value);return Number.isNaN(date.getTime())?'Date inconnue':new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(date); }
