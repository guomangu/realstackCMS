import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { cmsTransfer } from '@/cms/api/cms-transfer-client';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
export function SiteCloneCard({siteSlug}:{siteSlug:string}) {
 const [slug,setSlug]=useState(`${siteSlug}-copie`),[name,setName]=useState(''),[includeContent,setIncludeContent]=useState(false),[message,setMessage]=useState('');
 const clone=async()=>{try{const result=await cmsTransfer.clone(siteSlug,{slug,name:name||undefined,includeContent});setMessage(`Site cloné : ${result.site.name} (${result.site.slug})`);}catch(error){setMessage(error instanceof Error?error.message:'Duplication impossible.');}};
 return <View style={StyleSheet.flatten([{gap:10,padding:16}])}><ThemedText type="subtitle">Dupliquer ce site</ThemedText><FormField label="Identifiant du nouveau site" value={slug} onChangeText={setSlug}/><FormField label="Nom du nouveau site" value={name} onChangeText={setName}/><StudioBtn accessibilityState={{checked:includeContent}} onPress={()=>setIncludeContent(value=>!value)}><ThemedText>{includeContent?'✓ ':''}Inclure le contenu</ThemedText></StudioBtn><StudioBtn variant="primary" onPress={()=>void clone()}><ThemedText>Dupliquer ce site</ThemedText></StudioBtn>{message?<ThemedText accessibilityRole="alert">{message}</ThemedText>:null}</View>;
}
