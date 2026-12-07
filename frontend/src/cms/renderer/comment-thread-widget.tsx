import { useEffect, useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';
import { API_BASE_URL, cmsGet } from '@/cms/api/client-base';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import type { CmsDocumentPage } from '@/cms/types';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from '@/cms/studio/studio-btn';
type Comment = { id: string; createdAt?: string; data?: Record<string, unknown>; author?: string; handle?: string | null; body?: string; postSlug?: string | null; replies?: Comment[] };
async function loadComments(siteSlug: string, postSlug?: string, entityUid?: string): Promise<Comment[]> {
 let matched: Comment[] = [];
 try { const result = await cmsCommunity.commentsThread(siteSlug, { postSlug, entityUid }); matched = (result.items ?? []).filter(item => !postSlug || item.postSlug === postSlug || String(item.data?.postSlug ?? '') === postSlug || (item.postSlug == null && item.data?.postSlug == null)) as Comment[]; if (matched.length || !postSlug) return matched; } catch { /* use legacy fallback below */ }
 try { const entity = encodeURIComponent(entityUid || 'comment'), page = await cmsGet<CmsDocumentPage>(`/api/v1/cms/${encodeURIComponent(siteSlug)}/${entity}?limit=50`); return (page.items as Comment[]).filter(item => !postSlug || item.data?.postSlug === postSlug); } catch { return matched; }
}
export function CommentThreadWidget({ siteSlug, entityUid, postSlug, title }: { siteSlug: string; entityUid?: string; postSlug?: string; title?: string }) {
 const [items,setItems]=useState<Comment[]>([]),[loading,setLoading]=useState(true),[live,setLive]=useState(false),[sort,setSort]=useState<'desc'|'asc'>('desc'),[pageSize,setPageSize]=useState(5);
 useEffect(()=>{let active=true;loadComments(siteSlug,postSlug,entityUid).then(data=>{if(active)setItems(data);}).finally(()=>active&&setLoading(false));return()=>{active=false;};},[siteSlug,entityUid,postSlug]);
 useEffect(()=>{if(!live||typeof EventSource==='undefined')return;const es=new EventSource(`${API_BASE_URL.replace(/\/$/,'')}/api/v1/render/${encodeURIComponent(siteSlug)}/events`,{withCredentials:true});const refresh=(event:Event)=>{try{const payload=JSON.parse((event as MessageEvent<string>).data) as {entityUid?:string|null};if(payload.entityUid&&payload.entityUid!==(entityUid||'comment'))return;}catch{return;}loadComments(siteSlug,postSlug,entityUid).then(setItems);};for(const type of ['document.created','document.published','document.reacted'])es.addEventListener(type,refresh);return()=>{for(const type of ['document.created','document.published','document.reacted'])es.removeEventListener(type,refresh);es.close();};},[live,siteSlug,entityUid,postSlug]);
 const sorted=[...items].sort((a,b)=>{const left=Date.parse(a.createdAt??String(a.data?.createdAt??''))||0,right=Date.parse(b.createdAt??String(b.data?.createdAt??''))||0;return sort==='desc'?right-left:left-right;});
 return <View style={{gap:10}}><ThemedText type="subtitle">{title||'Commentaires'}</ThemedText><StudioBtn accessibilityState={{selected:live}} onPress={()=>setLive(value=>!value)}><ThemedText>{live?'✓ ':''}Flux temps réel</ThemedText></StudioBtn><View style={{flexDirection:'row',flexWrap:'wrap'}}><StudioBtn accessibilityState={{selected:sort==='desc'}} onPress={()=>setSort('desc')}><ThemedText>{sort==='desc'?'✓ ':''}Plus récents</ThemedText></StudioBtn><StudioBtn accessibilityState={{selected:sort==='asc'}} onPress={()=>setSort('asc')}><ThemedText>{sort==='asc'?'✓ ':''}Plus anciens</ThemedText></StudioBtn></View>{loading?<ThemedText>Chargement des commentaires…</ThemedText>:sorted.length?sorted.slice(0,pageSize).map(item=><CommentCard key={item.id} item={item} siteSlug={siteSlug} depth={0}/>):<ThemedText>Aucun commentaire pour le moment.</ThemedText>}{pageSize<sorted.length?<StudioBtn onPress={()=>setPageSize(size=>size+5)}><ThemedText>Afficher plus</ThemedText></StudioBtn>:null}</View>;
}
function CommentCard({ item, siteSlug, depth }: { item: Comment; siteSlug: string; depth: number }) {
 const data=item.data??item as unknown as Record<string,unknown>,author=String(data.author??data.username??'').trim(),handle=String(data.handle??'').trim(),body=String(data.body??data.comment??data.text??''),replies=(item.replies??data.replies??[]) as Comment[],valid=/^[a-zA-Z0-9_.-]{2,40}$/.test(handle||author)||(!handle&&/^[\p{L}\p{N}_. -]{2,80}$/u.test(author));
 const profileHandle=handle||author;
 return <View style={{padding:12,borderWidth:1,borderRadius:8,gap:4}}>{valid?<Link href={`/s/${siteSlug}/membre/${encodeURIComponent(profileHandle)}` as never} asChild><Pressable accessibilityRole="link"><ThemedText type="smallBold">{author||profileHandle}</ThemedText></Pressable></Link>:<ThemedText type="smallBold">{author||'Visiteur'}</ThemedText>}<CommentBody text={body} siteSlug={siteSlug}/>{depth<3&&replies.length>0?<View testID="comment-reply-list" style={{marginLeft:14,gap:6}}>{replies.map(reply=><CommentCard key={reply.id} item={reply} siteSlug={siteSlug} depth={depth+1}/>)}</View>:null}</View>;
}
function CommentBody({ text, siteSlug }: { text: string; siteSlug: string }) {
 const parts:React.ReactNode[]=[],pattern=/([@#])([A-Za-z0-9_.-]+)/g;let cursor=0,index=0,match:RegExpExecArray|null;
 while((match=pattern.exec(text))){if(match.index>0&&/[\w]/.test(text[match.index-1]))continue;if(match.index>cursor)parts.push(<ThemedText key={`text-${index++}`}>{text.slice(cursor,match.index)}</ThemedText>);const token=match[0],href=match[1]==='@'?`/s/${siteSlug}/membre/${encodeURIComponent(match[2])}`:`/s/${siteSlug}?tag=${encodeURIComponent(match[2])}`;parts.push(<Link key={`mention-${index++}`} href={href as never}><ThemedText>{token}</ThemedText></Link>);cursor=pattern.lastIndex;}
 if(cursor<text.length)parts.push(<ThemedText key={`text-${index}`}>{text.slice(cursor)}</ThemedText>);return <View style={{flexDirection:'row',flexWrap:'wrap'}}>{parts}</View>;
}
