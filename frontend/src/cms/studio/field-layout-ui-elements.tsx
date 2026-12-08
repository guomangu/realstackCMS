import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
const elements=['Titre de section','Filet horizontal','Conseil','Avertissement Markdown'];
export function FieldLayoutUiElements({onAdd,onBadges}:{onAdd:(element:string,text:string)=>void;onBadges?:(badges:string[])=>void}) {
 const [text,setText]=useState(''),[badges,setBadges]=useState<string[]>([]);const options=['* obligatoire','Conditionnel','Vignette','Visible sur carte'];
 const toggle=(v:string)=>{const next=badges.includes(v)?badges.filter(x=>x!==v):[...badges,v];setBadges(next);onBadges?.(next)};
 return <View style={{gap:8}}><ThemedText type="smallBold">Éléments d’interface</ThemedText><TextInput value={text} onChangeText={setText} placeholder="Texte ou consigne Markdown"/>{elements.map(e=><Pressable key={e} onPress={()=>onAdd(e,text)}><ThemedText>+ {e}</ThemedText></Pressable>)}<ThemedText>Statuts du champ</ThemedText>{options.map(b=><Pressable key={b} accessibilityRole="checkbox" accessibilityState={{checked:badges.includes(b)}} onPress={()=>toggle(b)}><ThemedText>{badges.includes(b)?'☑':'□'} {b}</ThemedText></Pressable>)}<View style={{padding:12,borderWidth:1,borderColor:'#ddd'}}><ThemedText>Carte · {text||'Aperçu du champ'}</ThemedText></View></View>;
}
