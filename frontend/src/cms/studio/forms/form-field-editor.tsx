import { View } from 'react-native';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import type { FormCondition, FormFieldDef } from '@/cms/api/cms-forms-client';
const types = [['Texte','text'],['Zone texte','textarea'],['Nombre','number'],['Email','email'],['Date','date'],['Sélection','select'],['Case à cocher','checkbox'],['Répétiteur','repeater'],['Calcul','computed']];
const operators = ['eq','ne','gt','lt','contains','notEmpty','in'];
export function FormFieldEditor({ fields, onChange }: { fields: FormFieldDef[]; onChange: (fields: FormFieldDef[]) => void }) {
  const patch = (i: number, value: Partial<FormFieldDef>) => onChange(fields.map((f,n) => n === i ? { ...f, ...value } : f));
  const add = (type: string) => onChange([...fields, { name: `${type}-${fields.length + 1}`, label: 'Nouveau champ', type, required: false }]);
  const move = (i: number, delta: number) => { const next=[...fields], target=i+delta; if(target<0||target>=next.length)return; [next[i],next[target]]=[next[target],next[i]]; onChange(next); };
  return <View style={{ gap: 8 }}><ThemedText type="smallBold">Champs du formulaire</ThemedText><View style={{ flexDirection:'row',flexWrap:'wrap' }}>{types.map(([label,type])=><StudioBtn key={type} onPress={()=>add(type)}><ThemedText>+ {label}</ThemedText></StudioBtn>)}</View>
    {fields.map((field,i)=><View key={field.name} style={{ gap: 5 }}><FormField label="Nom du champ" value={field.name} onChangeText={name=>patch(i,{name})}/><FormField label="Libellé" value={field.label} onChangeText={label=>patch(i,{label})}/><StudioBtn onPress={()=>patch(i,{required:!field.required})}><ThemedText>{field.required?'✓ Requis':'Requis'}</ThemedText></StudioBtn><View style={{flexDirection:'row'}}><StudioBtn onPress={()=>move(i,-1)}><ThemedText>↑</ThemedText></StudioBtn><StudioBtn onPress={()=>move(i,1)}><ThemedText>↓</ThemedText></StudioBtn><StudioBtn onPress={()=>onChange(fields.filter((_,n)=>n!==i))}><ThemedText>Retirer</ThemedText></StudioBtn></View>
      <ThemedText>Afficher si — Champ</ThemedText><ChoiceRow options={fields.filter(f=>f.name!==field.name).map(f=>f.name)} selected={field.showIf?.field ?? ''} onSelect={name=>patch(i,{showIf:{field:name,op:field.showIf?.op ?? 'eq',value:field.showIf?.value ?? ''}})}/><ThemedText>Opérateur</ThemedText><ChoiceRow options={operators} selected={field.showIf?.op ?? 'eq'} onSelect={op=>patch(i,{showIf:{field:field.showIf?.field ?? '',op:op as FormCondition['op'],value:field.showIf?.value}})}/><FormField label="Valeur" value={String(field.showIf?.value ?? '')} onChangeText={value=>patch(i,{showIf:{field:field.showIf?.field ?? '',op:field.showIf?.op ?? 'eq',value}})}/>
      {field.type==='computed'?<><FormField label="Formule" value={field.formula ?? ''} onChangeText={formula=>patch(i,{formula})}/><View style={{flexDirection:'row',flexWrap:'wrap'}}>{fields.map(f=><StudioBtn key={f.name} onPress={()=>patch(i,{formula:`${field.formula ?? ''}${f.name}`})}><ThemedText>{f.name}</ThemedText></StudioBtn>)}</View></>:null}{field.type==='repeater'?<><ThemedText>Sous-champs</ThemedText>{(field.subFields??[]).map((sub,j)=><StudioBtn key={sub.name} onPress={()=>patch(i,{subFields:field.subFields?.filter((_,n)=>n!==j)})}><ThemedText>Retirer {sub.label}</ThemedText></StudioBtn>)}<StudioBtn onPress={()=>patch(i,{subFields:[...(field.subFields??[]),{name:`item-${(field.subFields?.length??0)+1}`,label:'Nouvel élément',type:'text'}]})}><ThemedText>+ Sous-champ</ThemedText></StudioBtn></>:null}
    </View>)}
  </View>;
}
