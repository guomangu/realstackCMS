import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsNotifications, type CmsNotification } from '@/cms/api/cms-notifications-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
export function NotificationFeedWidget({siteSlug,handle,token,title}:{siteSlug:string;handle?:string;token?:string;title?:string}) {
 const [items,setItems]=useState<CmsNotification[]>([]),[unread,setUnread]=useState(0),[error,setError]=useState('');
 const reload=useCallback(async()=>{try{const result=await cmsNotifications.list(siteSlug,{handle,token});setItems(result.items);setUnread(result.unreadCount??result.items.filter(item=>!item.readAt&&!item.isRead).length);setError('');}catch(e){setError(e instanceof Error?e.message:'Notifications indisponibles.');}},[siteSlug,handle,token]);
 useEffect(()=>{let active=true;cmsNotifications.list(siteSlug,{handle,token}).then(result=>{if(active){setItems(result.items);setUnread(result.unreadCount??result.items.filter(item=>!item.readAt&&!item.isRead).length);}}).catch(e=>active&&setError(e instanceof Error?e.message:'Notifications indisponibles.'));return()=>{active=false;};},[siteSlug,handle,token]);
 const markAll=async()=>{try{await cmsNotifications.markRead(siteSlug,{handle,token});await reload();}catch(e){setError(e instanceof Error?e.message:'Impossible de marquer comme lu.');}};
 return <View style={{gap:8}}><ThemedText type="subtitle">{title||'Notifications'}</ThemedText><ThemedText>Non lues : {unread}</ThemedText>{items.length?<>{items.map(item=><View key={item.id} style={{padding:10,borderWidth:1,borderRadius:8,gap:3}}><ThemedText type="smallBold">{item.kind} · {item.readAt||item.isRead?'Lue':'Non lue'}</ThemedText><ThemedText>{item.excerpt||'Nouvelle notification'}</ThemedText></View>)}{unread?<StudioBtn onPress={()=>void markAll()}><ThemedText>Tout marquer lu</ThemedText></StudioBtn>:null}</>:error?<ThemedText accessibilityRole="alert">{error}</ThemedText>:<ThemedText>Aucune notification pour le moment.</ThemedText>}{error&&items.length?<ThemedText accessibilityRole="alert">{error}</ThemedText>:null}</View>;
}
