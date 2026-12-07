import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { cmsCommunity } from '@/cms/api/cms-community-client';
type Result = { id?: string; title?: string; name?: string; slug?: string; path?: string; url?: string; excerpt?: string; entityUid?: string; hashtags?: string[] };
export function SiteSearchBar({ siteSlug }: { siteSlug: string }) {
 const [query,setQuery]=useState(''),[tag,setTag]=useState(''),[items,setItems]=useState<Result[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const search=async(nextTag=tag)=>{if(!query.trim()&&!nextTag.trim())return;setBusy(true);setError('');try{const cleanTag=nextTag.trim().replace(/^#/,'');const result=cleanTag?await cmsCommunity.searchPublic(siteSlug,query.trim(),undefined,undefined,cleanTag):await cmsCommunity.searchPublic(siteSlug,query.trim());setItems(result.items??[]);}catch(e){setError(e instanceof Error?e.message:'Recherche indisponible.');}finally{setBusy(false);}};
 const href=(item:Result)=>item.url?`/s/${siteSlug}${item.url}`:item.path??`/s/${siteSlug}/${item.entityUid?`${item.entityUid}/`:''}${item.slug??item.id??''}`;
 return <View style={{gap:8,padding:12}}><FormField label="Rechercher sur le site" placeholder="Rechercher sur le site…" value={query} onChangeText={setQuery} onSubmitEditing={()=>void search()}/><FormField label="Filtrer par #hashtag" placeholder="#guide" value={tag} onChangeText={setTag} onSubmitEditing={()=>void search()}/><StudioBtn variant="primary" disabled={busy} onPress={()=>void search()}><ThemedText>Rechercher</ThemedText></StudioBtn>{error?<ThemedText accessibilityRole="alert">{error}</ThemedText>:null}{items.map((item,i)=>{const tags=[...new Set((item.hashtags??[]).map(value=>value.replace(/^#/,'').trim()).filter(Boolean))];const key=item.id??item.slug??String(i);return <View key={key} style={StyleSheet.flatten([{padding:12,borderWidth:1,borderRadius:8,gap:4}])}><Link href={href(item) as never} asChild><Pressable accessibilityRole="link"><ThemedText type="smallBold">{item.title??item.name??'Résultat'}</ThemedText>{item.excerpt?<ThemedText>{item.excerpt}</ThemedText>:null}</Pressable></Link>{tags.length?<View style={{flexDirection:'row',flexWrap:'wrap'}}>{tags.map(value=><StudioBtn key={`${key}-${value}`} onPress={()=>{setTag(value);void search(value);}}><ThemedText>#{value}</ThemedText></StudioBtn>)}</View>:null}</View>;})}</View>;
}
