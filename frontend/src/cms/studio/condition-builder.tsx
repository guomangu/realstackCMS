import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from './studio-btn';
type Rule={field:string;operator:string;value:string};
export function ConditionBuilder({ onChange }: { onChange:(value:{match:'all'|'any';rules:Rule[]})=>void }) {
 const [match,setMatch]=useState<'all'|'any'>('all'),[rules,setRules]=useState<Rule[]>([{field:'',operator:'equals',value:''}]);
 const update=(index:number,key:keyof Rule,value:string)=>{const next=rules.map((r,i)=>i===index?{...r,[key]:value}:r);setRules(next);onChange({match,rules:next})};
 const addRule=()=>{const next=[...rules,{field:'',operator:'equals',value:''}];setRules(next);onChange({match,rules:next})};
 return <View style={{gap:6}}><View style={{flexDirection:'row',gap:8}}>{[['all','Tout'],['any','N importe lequel']].map(([value,label])=><StudioBtn key={value} accessibilityState={{selected:match===value}} onPress={()=>{const m=value as 'all'|'any';setMatch(m);onChange({match:m,rules})}}><ThemedText>{match===value?'● ':''}{label}</ThemedText></StudioBtn>)}</View>{rules.map((r,i)=><View key={i} style={{flexDirection:'row',gap:4}}><TextInput accessibilityLabel="Champ" placeholder="Champ" value={r.field} onChangeText={v=>update(i,'field',v)}/><TextInput accessibilityLabel="Opérateur" placeholder="Opérateur" value={r.operator} onChangeText={v=>update(i,'operator',v)}/><TextInput accessibilityLabel="Valeur" placeholder="Valeur" value={r.value} onChangeText={v=>update(i,'value',v)}/></View>)}<StudioBtn onPress={addRule}><ThemedText>+ Ajouter une condition</ThemedText></StudioBtn></View>;
}
