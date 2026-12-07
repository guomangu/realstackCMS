import { Pressable,View } from 'react-native';
import type { CmsDocument } from '../types';
import { ThemedText } from '@/components/themed-text';
import { CraftStatusPill } from './craft-status-pill';
export function ElementCardGrid({documents,onOpen}:{documents:CmsDocument[];onOpen:(doc:CmsDocument)=>void}){
 return <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{documents.map(doc=><Pressable accessibilityRole="button" key={doc.id} onPress={()=>onOpen(doc)} style={{width:240,padding:16,gap:8,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E2E5EB'}}><ThemedText>▤</ThemedText><ThemedText>{doc.slug??doc.id}</ThemedText><CraftStatusPill status={doc.status==='published'?'Publié':doc.status==='scheduled'?'Programmé':doc.status==='expired'?'Expiré':'Brouillon'}/></Pressable>)}</View>;
}
