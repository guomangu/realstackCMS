import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsGet } from '@/cms/api/client-base';
import type { CmsDocumentPage } from '@/cms/types';
import { ThemedText } from '@/components/themed-text';
type Comment = { id: string; data: Record<string, unknown> };
export function CommentThreadWidget({siteSlug,entityUid,postSlug,title}:{siteSlug:string;entityUid?:string;postSlug?:string;title?:string}) {
 const [items,setItems]=useState<Comment[]>([]),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;const entity=encodeURIComponent(entityUid||'comment');cmsGet<CmsDocumentPage>(`/api/v1/cms/${encodeURIComponent(siteSlug)}/${entity}?limit=50`).then(page=>{if(active)setItems((page.items as Comment[]).filter(item=>!postSlug||item.data?.postSlug===postSlug));}).catch(()=>active&&setItems([])).finally(()=>active&&setLoading(false));return()=>{active=false;};},[siteSlug,entityUid,postSlug]);
 return <View style={{gap:10}}><ThemedText type="subtitle">{title||'Commentaires'}</ThemedText>{loading?<ThemedText>Chargement des commentaires…</ThemedText>:items.length?items.map(item=><View key={item.id} style={{padding:12,borderWidth:1,borderRadius:8,gap:4}}><ThemedText type="smallBold">{String(item.data.author??item.data.username??'Visiteur')}</ThemedText><ThemedText>{String(item.data.body??item.data.comment??item.data.text??'')}</ThemedText></View>):<ThemedText>Aucun commentaire pour le moment.</ThemedText>}</View>;
}
