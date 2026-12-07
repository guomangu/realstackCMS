import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsGet } from '@/cms/api/client-base';
import type { CmsDocumentPage } from '@/cms/types';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from '@/cms/studio/studio-btn';
type Comment = { id: string; createdAt?: string; data: Record<string, unknown> };
export function CommentThreadWidget({siteSlug,entityUid,postSlug,title}:{siteSlug:string;entityUid?:string;postSlug?:string;title?:string}) {
 const [items,setItems]=useState<Comment[]>([]),[loading,setLoading]=useState(true);
 const [sort,setSort]=useState<'desc'|'asc'>('desc'),[pageSize,setPageSize]=useState(5);
 useEffect(()=>{let active=true;const entity=encodeURIComponent(entityUid||'comment');cmsGet<CmsDocumentPage>(`/api/v1/cms/${encodeURIComponent(siteSlug)}/${entity}?limit=50`).then(page=>{if(active)setItems((page.items as Comment[]).filter(item=>!postSlug||item.data?.postSlug===postSlug));}).catch(()=>active&&setItems([])).finally(()=>active&&setLoading(false));return()=>{active=false;};},[siteSlug,entityUid,postSlug]);
 const sorted=[...items].sort((a,b)=>{const left=Date.parse(a.createdAt??String(a.data.createdAt??''))||0,right=Date.parse(b.createdAt??String(b.data.createdAt??''))||0;return sort==='desc'?right-left:left-right;});
 return <View style={{gap:10}}><ThemedText type="subtitle">{title||'Commentaires'}</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap'}}><StudioBtn accessibilityState={{selected:sort==='desc'}} onPress={()=>setSort('desc')}><ThemedText>{sort==='desc'?'✓ ':''}Plus récents</ThemedText></StudioBtn><StudioBtn accessibilityState={{selected:sort==='asc'}} onPress={()=>setSort('asc')}><ThemedText>{sort==='asc'?'✓ ':''}Plus anciens</ThemedText></StudioBtn></View>{loading?<ThemedText>Chargement des commentaires…</ThemedText>:sorted.length?sorted.slice(0,pageSize).map(item=><View key={item.id} style={{padding:12,borderWidth:1,borderRadius:8,gap:4}}><ThemedText type="smallBold">{String(item.data.author??item.data.username??'Visiteur')}</ThemedText><ThemedText>{String(item.data.body??item.data.comment??item.data.text??'')}</ThemedText></View>):<ThemedText>Aucun commentaire pour le moment.</ThemedText>}{pageSize<sorted.length?<StudioBtn onPress={()=>setPageSize(size=>size+5)}><ThemedText>Afficher plus</ThemedText></StudioBtn>:null}</View>;
}
