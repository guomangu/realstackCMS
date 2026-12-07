import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsForms, type FormModerationStatus, type FormSubmission } from '@/cms/api/cms-forms-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
const filters: [string, FormModerationStatus | ''][] = [['Toutes',''],['Brouillon','draft'],['En attente','pending'],['Publié','published'],['Rejeté','rejected']];
const actions: [string, FormModerationStatus][] = [['Approuver & publier','published'],['Rejeter','rejected'],['Remettre en attente','pending']];
export function FormSubmissionsPanel({ siteSlug, formUid }: { siteSlug: string; formUid: string }) {
 const [items,setItems] = useState<FormSubmission[]>([]), [filter,setFilter] = useState<FormModerationStatus | ''>(''), [error,setError] = useState('');
 const reload = useCallback(() => cmsForms.submissions(siteSlug,formUid,undefined,filter || undefined).then(r=>setItems(r.items)).catch(e=>setError(String(e))), [siteSlug,formUid,filter]);
 useEffect(()=>{void reload();},[reload]);
 const act = async (id:string,status:FormModerationStatus) => { try { await cmsForms.moderateSubmission(siteSlug,id,status); await reload(); } catch(e) { setError(String(e)); } };
 return <View style={{gap:8}}><ThemedText type="subtitle">Soumissions / modération</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap'}}>{filters.map(([label,value])=><StudioBtn key={label} onPress={()=>setFilter(value)}><ThemedText>{filter===value?'✓ ':''}{label}</ThemedText></StudioBtn>)}</View>{items.map(item=><View key={item.id} style={{gap:5}}><ThemedText>{item.id} • {item.status} • modération : {item.moderationStatus ?? '—'}</ThemedText><ThemedText>{JSON.stringify({data:item.data,computed:item.computed})}</ThemedText>{item.targetDocumentId?<ThemedText>Document lié : {item.targetDocumentId}</ThemedText>:null}<View style={{flexDirection:'row',flexWrap:'wrap'}}>{actions.map(([label,status])=><StudioBtn key={label} onPress={()=>void act(item.id,status)}><ThemedText>{label}</ThemedText></StudioBtn>)}<StudioBtn variant="danger" onPress={()=>void cmsForms.deleteSubmission(siteSlug,item.id).then(reload)}><ThemedText>Supprimer</ThemedText></StudioBtn></View></View>)}{error?<ThemedText>{error}</ThemedText>:null}</View>;
}
