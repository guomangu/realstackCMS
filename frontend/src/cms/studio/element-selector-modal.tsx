import { Modal, Pressable, ScrollView, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function ElementSelectorModal({ visible, elements, onSelect, onClose }: { visible:boolean; elements:{id:string;label:string}[]; onSelect:(id:string)=>void; onClose:()=>void }) {
 return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}><View style={{flex:1,justifyContent:'center',padding:24,backgroundColor:'#0005'}}><View style={{maxHeight:'80%',padding:20,backgroundColor:'#fff'}}><ThemedText type="subtitle">Sélectionner un élément</ThemedText><ScrollView>{elements.map(e=><Pressable key={e.id} onPress={()=>{onSelect(e.id);onClose()}}><ThemedText>{e.label}</ThemedText></Pressable>)}</ScrollView><Pressable onPress={onClose}><ThemedText>Annuler</ThemedText></Pressable></View></View></Modal>;
}
