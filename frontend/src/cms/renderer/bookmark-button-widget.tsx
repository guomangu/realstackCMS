import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { cmsBookmarks } from '@/cms/api/cms-bookmarks-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
function visitorToken(siteSlug: string): string { try { return typeof window !== 'undefined' ? window.sessionStorage.getItem(`rs:visitor-jwt:${siteSlug}`) ?? '' : ''; } catch { return ''; } }
export function BookmarkButtonWidget({ siteSlug, entityUid, docId, slug, docTitle, label }: { siteSlug: string; entityUid: string; docId: string; slug?: string; docTitle?: string; label?: string }) {
 const [jwt]=useState(()=>visitorToken(siteSlug)),[saved,setSaved]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{if(!jwt)return;let live=true;cmsBookmarks.list(siteSlug,jwt).then(result=>live&&setSaved(result.items.some(item=>item.entityUid===entityUid&&item.documentId===docId))).catch(()=>{});return()=>{live=false;};},[siteSlug,jwt,entityUid,docId]);
 const toggle=async()=>{if(!jwt){setNotice('Connectez-vous sur Mon compte pour enregistrer.');return;}try{if(saved){await cmsBookmarks.remove(siteSlug,jwt,entityUid,docId);setSaved(false);}else{await cmsBookmarks.save(siteSlug,jwt,{entityUid,documentId:docId,slug,title:docTitle});setSaved(true);}setNotice('');}catch(e){setNotice(e instanceof Error?e.message:'Favori indisponible.');}};
 return <View style={{gap:4}}><StudioBtn testID="bookmark-button-widget" accessibilityState={{selected:saved}} onPress={()=>void toggle()}><ThemedText>{saved?'✓ ':'🔖 '}{label||(saved?'Enregistré':'Favori')}</ThemedText></StudioBtn>{notice?<ThemedText>{notice}</ThemedText>:null}</View>;
}
