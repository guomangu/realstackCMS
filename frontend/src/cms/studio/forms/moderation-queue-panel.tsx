import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsForms, type FormModerationStatus } from '@/cms/api/cms-forms-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
const filters: { label: string; value: FormModerationStatus | '' }[] = [{ label: 'En attente', value: 'pending' }, { label: 'Toutes', value: '' }, { label: 'Brouillon', value: 'draft' }, { label: 'Publié', value: 'published' }, { label: 'Rejeté', value: 'rejected' }];
type QueueItem = Awaited<ReturnType<typeof cmsForms.listAllSubmissions>>['items'][number];
export function ModerationQueuePanel({ siteSlug }: { siteSlug: string }) {
 const [filter,setFilter]=useState<FormModerationStatus|''>('pending'),[items,setItems]=useState<QueueItem[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState('');
 const reload=useCallback(()=>cmsForms.listAllSubmissions(siteSlug,filter||undefined).then(result=>setItems(result.items??[])).catch(e=>setError(e instanceof Error?e.message:'File indisponible.')),[siteSlug,filter]);
 useEffect(()=>{void reload();},[reload]);
 const moderate=async(item:QueueItem,status:FormModerationStatus)=>{setBusy(item.id);try{await cmsForms.moderateSubmission(siteSlug,item.id,status);await reload();}catch(e){setError(e instanceof Error?e.message:'Action impossible.');}finally{setBusy('');}};
 return <View style={{gap:8}}><ThemedText type="subtitle">File de modération globale</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap'}}>{filters.map(item=><StudioBtn key={item.label} accessibilityState={{selected:filter===item.value}} onPress={()=>setFilter(item.value)}><ThemedText>{item.label}</ThemedText></StudioBtn>)}</View>{items.map(item=><View key={item.id} style={{padding:10,borderWidth:1,borderRadius:8,gap:5}}><ThemedText type="smallBold">{item.formName??item.formUid}</ThemedText><ThemedText>{JSON.stringify(item.data).slice(0,200)}</ThemedText><View style={{flexDirection:'row',gap:6}}><StudioBtn disabled={busy===item.id} onPress={()=>void moderate(item,'published')}><ThemedText>Approuver</ThemedText></StudioBtn><StudioBtn disabled={busy===item.id} variant="danger" onPress={()=>void moderate(item,'rejected')}><ThemedText>Rejeter</ThemedText></StudioBtn></View></View>)}{!items.length&&!error?<ThemedText>Aucune soumission dans cette file.</ThemedText>:null}{error?<ThemedText accessibilityRole="alert">{error}</ThemedText>:null}</View>;
}
