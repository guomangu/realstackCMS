import { useState } from 'react';
import { View } from 'react-native';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { MediaPickerModal } from '@/cms/studio/media-picker-modal';
import type { CmsMediaItem } from '@/cms/api/cms-media-client';
import type { SiteThemeConfig } from '@/cms/types-base';
import { ThemedText } from '@/components/themed-text';
const assets = [['Image de fond du site','backgroundImageUrl'],['Vidéo de fond du site','backgroundVideoUrl'],['Logo du site','logoUrl']] as const;
export function SiteVariablesEditor({ siteSlug, initial, onSave }: { siteSlug: string; initial: SiteThemeConfig; onSave: (value: SiteThemeConfig) => Promise<void> }) {
 const [value,setValue] = useState(initial), [picker,setPicker] = useState(''), [message,setMessage] = useState('');
 const updateVariable = (key:string,v:string) => setValue(s=>({...s,variables:{...s.variables,[key]:v}}));
 return <View style={{gap:10}}><ThemedText type="subtitle">Variables du site</ThemedText>{assets.map(([label,key])=><View key={key}><FormField label={label} value={value.variables[key] ?? ''} onChangeText={v=>updateVariable(key,v)}/><StudioBtn onPress={()=>setPicker(key)}><ThemedText>Choisir dans le DAM</ThemedText></StudioBtn><MediaPickerModal siteSlug={siteSlug} visible={picker===key} onClose={()=>setPicker('')} onSelect={(asset:CmsMediaItem)=>updateVariable(key,asset.url)}/></View>)}<ThemedText>Variables personnalisées — utilisables avec {'{{var.cle}}'}</ThemedText>{Object.entries(value.variables.customVars).map(([key,v])=><View key={key} style={{flexDirection:'row',gap:6}}><FormField label="Clé" value={key} onChangeText={next=>{const vars={...value.variables.customVars};delete vars[key];vars[next]=v;setValue(s=>({...s,variables:{...s.variables,customVars:vars}}));}}/><FormField label="Valeur" value={String(v ?? '')} onChangeText={next=>setValue(s=>({...s,variables:{...s.variables,customVars:{...s.variables.customVars,[key]:next}}}))}/></View>)}<StudioBtn onPress={()=>setValue(s=>({...s,variables:{...s.variables,customVars:{...s.variables.customVars,'nouvelle-variable':''}}}))}><ThemedText>+ Variable</ThemedText></StudioBtn><StudioBtn variant="primary" onPress={()=>void onSave(value).then(()=>setMessage('Variables enregistrées.')).catch(err=>setMessage(err instanceof Error?err.message:'Erreur lors de l’enregistrement des variables.'))}><ThemedText>Enregistrer les variables</ThemedText></StudioBtn>{message?<ThemedText>{message}</ThemedText>:null}</View>;
}
