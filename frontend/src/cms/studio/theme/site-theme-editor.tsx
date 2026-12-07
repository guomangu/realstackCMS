import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { FormField } from '@/cms/studio/form-field';
import { ThemedText } from '@/components/themed-text';
import type { SiteThemeConfig } from '@/cms/types-base';
import { themePresets } from './theme-presets';
const defaults = { dark: ['#111827','#1f2937','#f9fafb','#374151','#8b5cf6'], dim: ['#34343b','#44444d','#f4f4f5','#666670','#a78bfa'], light: ['#f8fafc','#eef2f6','#1e293b','#cbd5e1','#4f46e5'] };
const keys = ['background','surface','text','border','accent'] as const, labels = ['Fond','Surface','Texte','Bordures','Accent'];
export function SiteThemeEditor({ initial, onSave }: { initial: SiteThemeConfig; onSave: (value: SiteThemeConfig) => Promise<void> }) {
 const [value,setValue] = useState(initial), [message,setMessage] = useState('');
 const mode = (m: SiteThemeConfig['mode']) => setValue(v=>({...v,mode:m,colors:Object.fromEntries(keys.map((k,i)=>[k,defaults[m][i]])) as SiteThemeConfig['colors']}));
 return <View style={{gap:10}}><ThemedText type="subtitle">Thème du site</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap'}}>{themePresets.map(preset=><StudioBtn key={preset.label} onPress={()=>setValue(current=>({...current,mode:preset.mode,colors:preset.colors}))}><ThemedText>{preset.label}</ThemedText></StudioBtn>)}</View><View style={{flexDirection:'row',flexWrap:'wrap'}}>{(['dark','dim','light'] as const).map((m,i)=><StudioBtn key={m} onPress={()=>mode(m)}><ThemedText>{value.mode===m?'✓ ':''}{['Sombre','Mi-sombre','Clair'][i]}</ThemedText></StudioBtn>)}</View>{keys.map((k,i)=><FormField key={k} label={labels[i]} value={value.colors[k]} onChangeText={v=>setValue(s=>({...s,colors:{...s.colors,[k]:v}}))}/>)}<View style={StyleSheet.flatten([{flexDirection:'row',height:56,borderRadius:12,overflow:'hidden'}, {backgroundColor:value.colors.background,borderColor:value.colors.border,borderWidth:1}])}><View style={{flex:1,backgroundColor:value.colors.surface}}/><View style={{flex:1,backgroundColor:value.colors.accent}}/><ThemedText style={{color:value.colors.text,alignSelf:'center'}}>Aperçu</ThemedText></View><StudioBtn variant="primary" onPress={()=>void onSave(value).then(()=>setMessage('Thème enregistré.'))}><ThemedText>Enregistrer le thème</ThemedText></StudioBtn>{message?<ThemedText>{message}</ThemedText>:null}</View>;
}
