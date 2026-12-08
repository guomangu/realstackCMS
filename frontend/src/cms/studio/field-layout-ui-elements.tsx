import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { StudioBtn } from './studio-btn';
const elements=['Titre de section','Filet horizontal','Conseil','Avertissement Markdown'];
export function FieldLayoutUiElements({onAdd,onBadges}:{onAdd:(element:string,text:string)=>void;onBadges?:(badges:string[])=>void}) {
 const [text,setText]=useState(''),[badges,setBadges]=useState<string[]>([]);const theme=useTheme();const options=['* obligatoire','Conditionnel','Vignette','Visible sur carte'];
 const toggle=(v:string)=>{const next=badges.includes(v)?badges.filter(x=>x!==v):[...badges,v];setBadges(next);onBadges?.(next)};
 return <View style={{padding:14,gap:12,borderWidth:1,borderColor:theme.border,borderRadius:14,backgroundColor:theme.backgroundElement}}><ThemedText type="subtitle">Éléments d’interface</ThemedText>
  <View style={{padding:12,gap:10,borderWidth:1,borderColor:theme.border,borderRadius:10}}><ThemedText type="smallBold">Ajouter un élément</ThemedText><TextInput accessibilityLabel="Texte ou consigne Markdown" value={text} onChangeText={setText} placeholder="Texte ou consigne Markdown" placeholderTextColor={theme.textSecondary} style={{minHeight:46,padding:12,borderWidth:1,borderColor:theme.border,borderRadius:8,color:theme.text}}/>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{elements.map(e=><StudioBtn key={e} onPress={()=>onAdd(e,text)}><ThemedText>+ {e}</ThemedText></StudioBtn>)}</View></View>
  <View style={{padding:12,gap:10,borderWidth:1,borderColor:theme.border,borderRadius:10}}><ThemedText type="smallBold">Statuts du champ</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{options.map(b=><StudioBtn key={b} accessibilityRole="checkbox" accessibilityState={{checked:badges.includes(b)}} variant={badges.includes(b)?'primary':'secondary'} onPress={()=>toggle(b)}><ThemedText style={{color:badges.includes(b)?'#fff':theme.text}}>{badges.includes(b)?'☑':'□'} {b}</ThemedText></StudioBtn>)}</View></View>
  <View style={{padding:12,borderWidth:1,borderColor:theme.border,borderRadius:10,backgroundColor:theme.background}}><ThemedText>Carte · {text||'Aperçu du champ'}</ThemedText></View></View>;
}
