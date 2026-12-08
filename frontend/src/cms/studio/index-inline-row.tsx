import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function IndexInlineRow({id,slug,title,enabled,onSave}:{id:string;slug:string;title:string;enabled:boolean;onSave:(id:string,data:{slug:string;title:string;enabled:boolean})=>void}) {
 const [name,setName]=useState(title),[path,setPath]=useState(slug),[active,setActive]=useState(enabled);
 return <View style={{flexDirection:'row',gap:6,alignItems:'center'}}><TextInput accessibilityLabel={`Titre ${slug}`} value={name} onChangeText={setName}/><TextInput accessibilityLabel={`Slug ${slug}`} value={path} onChangeText={setPath}/><Pressable accessibilityRole="checkbox" accessibilityState={{checked:active}} onPress={()=>setActive(!active)}><ThemedText>{active?'☑':'□'}</ThemedText></Pressable><Pressable accessibilityRole="button" onPress={()=>onSave(id,{slug:path,title:name,enabled:active})}><ThemedText>Enregistrer ligne</ThemedText></Pressable></View>;
}
