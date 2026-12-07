import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { cmsEndUserPortal, type PortalSubmission, type PortalUser } from './api/cms-enduser-portal-client';
import { FormField } from './studio/form-field';
import { StudioBtn } from './studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { useSitePage } from './hooks/use-site-page';
import { PageRenderer } from './renderer/page-renderer';
import { NotificationFeedWidget } from './renderer/notification-feed-widget';
const storageKey=(slug:string)=>`rs:visitor-jwt:${slug}`;
export function EndUserPortalScreen({siteSlug}:{siteSlug:string}) {
 const [jwt,setJwt]=useState(()=>typeof window==='undefined'?'':sessionStorage.getItem(storageKey(siteSlug))??'');
 const [register,setRegister]=useState(false),[email,setEmail]=useState(''),[username,setUsername]=useState(''),[password,setPassword]=useState('');
 const [user,setUser]=useState<PortalUser|null>(null),[items,setItems]=useState<PortalSubmission[]>([]),[edits,setEdits]=useState<Record<string,string>>({}),[message,setMessage]=useState('');
 const page=useSitePage(siteSlug,'/');
 const load=async(token:string)=>{const [who,list]=await Promise.all([cmsEndUserPortal.me(siteSlug,token),cmsEndUserPortal.mySubmissions(siteSlug,token)]);setUser(who.user);setItems(list.items);};
 useEffect(()=>{if(!jwt)return;let active=true;Promise.all([cmsEndUserPortal.me(siteSlug,jwt),cmsEndUserPortal.mySubmissions(siteSlug,jwt)]).then(([who,list])=>{if(active){setUser(who.user);setItems(list.items);}}).catch(e=>active&&setMessage(e instanceof Error?e.message:'Session indisponible.'));return()=>{active=false;};},[jwt,siteSlug]);
 const authenticate=async()=>{try{const result=register?await cmsEndUserPortal.register(siteSlug,{email,username,password}):await cmsEndUserPortal.login(siteSlug,{email,password});sessionStorage.setItem(storageKey(siteSlug),result.jwt);setUser(result.user);setJwt(result.jwt);setMessage('');}catch(e){setMessage(e instanceof Error?e.message:'Connexion impossible.');}};
 const logout=()=>{sessionStorage.removeItem(storageKey(siteSlug));setJwt('');setUser(null);setItems([]);setPassword('');};
 const save=async(item:PortalSubmission)=>{try{const data=JSON.parse(edits[item.id]??JSON.stringify(item.data)) as Record<string,unknown>;await cmsEndUserPortal.updateMySubmission(siteSlug,item.formUid,item.id,data,jwt);await load(jwt);setMessage('Modification enregistrée.');}catch(e){setMessage(e instanceof Error?e.message:'Vérifiez le JSON avant de modifier.');}};
 return <ScrollView contentContainerStyle={{gap:16,padding:16}}>{page.data&&!('redirect'in page.data)?<PageRenderer rendered={page.data}/>:null}<ThemedText type="title">Mon compte visiteur</ThemedText>{jwt?<View style={{gap:10}}><ThemedText>Connecté : {user?.email??email}</ThemedText><NotificationFeedWidget siteSlug={siteSlug} handle={user?.username||user?.email?.split('@')[0]} token={jwt}/><StudioBtn onPress={logout}><ThemedText>Se déconnecter</ThemedText></StudioBtn><ThemedText type="subtitle">Mes soumissions</ThemedText>{items.map(item=><View key={item.id} style={{gap:6}}><ThemedText>{item.formUid} • {item.moderationStatus??'En traitement'}</ThemedText><FormField label="Données (JSON)" value={edits[item.id]??JSON.stringify(item.data)} onChangeText={value=>setEdits(s=>({...s,[item.id]:value}))} multiline/><StudioBtn onPress={()=>void save(item)}><ThemedText>Enregistrer modification</ThemedText></StudioBtn></View>)}</View>:<View style={{gap:10}}><View style={{flexDirection:'row',flexWrap:'wrap'}}><StudioBtn onPress={()=>setRegister(false)}><ThemedText>{register?'':'✓ '}Connexion visiteur</ThemedText></StudioBtn><StudioBtn onPress={()=>setRegister(true)}><ThemedText>{register?'✓ ':''}Créer un compte visiteur</ThemedText></StudioBtn></View><FormField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address"/><FormField label="Nom d'utilisateur" value={username} onChangeText={setUsername}/><FormField label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry/><StudioBtn variant="primary" onPress={()=>void authenticate()}><ThemedText>{register?'Créer mon compte':'Connexion'}</ThemedText></StudioBtn></View>}{message?<ThemedText accessibilityRole="alert">{message}</ThemedText>:null}</ScrollView>;
}
