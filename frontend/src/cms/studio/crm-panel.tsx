import { useEffect, useState } from 'react';
import { View, ScrollView, TextInput, Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Campaign, CrmContact, addCrmContact, createCampaign, listCampaigns, listCrmContacts, sendCampaign } from '@/cms/api/cms-crm-client';
export function CrmPanel({siteSlug}:{siteSlug:string}) {
 const theme=useTheme(),[contacts,setContacts]=useState<CrmContact[]>([]),[campaigns,setCampaigns]=useState<Campaign[]>([]),[tag,setTag]=useState(''),[email,setEmail]=useState(''),[name,setName]=useState(''),[subject,setSubject]=useState(''),[segmentTag,setSegmentTag]=useState(''),[bodyMarkdown,setBodyMarkdown]=useState('');
 const refresh=()=>{listCrmContacts(siteSlug,tag||undefined).then(r=>setContacts(r.items??[])).catch(()=>{});listCampaigns(siteSlug).then(r=>setCampaigns(r.items??[])).catch(()=>{});};
 useEffect(()=>{refresh();},[siteSlug,tag]);
 const input=(value:string,onChangeText:(v:string)=>void,placeholder:string)=><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={theme.textSecondary} style={{padding:10,borderWidth:1,borderColor:theme.border,color:theme.text}}/>;
 const button=(label:string,onPress:()=>void)=><Pressable accessibilityRole="button" onPress={onPress} style={{padding:10,backgroundColor:theme.surface,borderRadius:6}}><ThemedText>{label}</ThemedText></Pressable>;
 return <ScrollView contentContainerStyle={{padding:16,gap:10}}><ThemedText type="subtitle">Contacts</ThemedText>{input(tag,setTag,'Filtrer par tag')}{input(email,setEmail,'Email')}{input(name,setName,'Nom (facultatif)')}{button('Ajouter le contact',()=>void addCrmContact(siteSlug,{email,name:name||undefined,tags:tag?[tag]:[]}).then(refresh))}{contacts.map(c=><ThemedText key={c.id}>{c.name||c.email} · {c.tags?.join(', ')}</ThemedText>)}<ThemedText type="subtitle">Newsletter</ThemedText>{input(subject,setSubject,'Sujet')}{input(segmentTag,setSegmentTag,'Tag du segment')}{input(bodyMarkdown,setBodyMarkdown,'Contenu Markdown')}{button('Créer la campagne',()=>void createCampaign(siteSlug,{subject,segmentTag,bodyMarkdown}).then(refresh))}{campaigns.map(c=><View key={c.id} style={{gap:6}}><ThemedText>{c.subject} · {c.status??'brouillon'}</ThemedText>{button('Envoyer',()=>void sendCampaign(siteSlug,c.id).then(refresh))}</View>)}</ScrollView>;
}
