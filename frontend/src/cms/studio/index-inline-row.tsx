import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from './studio-btn';
import { useTheme } from '@/hooks/use-theme';
export function IndexInlineRow({id,slug,title,enabled,onSave}:{id:string;slug:string;title:string;enabled:boolean;onSave:(id:string,data:{slug:string;title:string;enabled:boolean})=>void}) {
 const [name,setName]=useState(title),[path,setPath]=useState(slug),[active,setActive]=useState(enabled); const theme=useTheme();
 return <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center',padding:10,borderWidth:1,borderColor:theme.border,borderRadius:10}}><TextInput accessibilityLabel={`Titre ${slug}`} value={name} onChangeText={setName} style={{minHeight:44,padding:10,borderWidth:1,borderColor:theme.border,borderRadius:8,color:theme.text}}/><TextInput accessibilityLabel={`Slug ${slug}`} value={path} onChangeText={setPath} style={{minHeight:44,padding:10,borderWidth:1,borderColor:theme.border,borderRadius:8,color:theme.text}}/><StudioBtn accessibilityRole="checkbox" accessibilityState={{checked:active}} variant={active?'primary':'secondary'} onPress={()=>setActive(!active)}><ThemedText style={{color:active?'#fff':theme.text}}>{active?'✓ Activé':'Activer'}</ThemedText></StudioBtn><StudioBtn onPress={()=>onSave(id,{slug:path,title:name,enabled:active})}><ThemedText>Enregistrer ligne</ThemedText></StudioBtn></View>;
}
