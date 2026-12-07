import { View } from 'react-native';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import type { FormDef, FormFieldDef } from '@/cms/api/cms-forms-client';
type Entity = { uid: string; displayName: string; fields: { name: string; label?: string }[] };
export function FormMappingEditor({ fields, entities, value, onChange }: { fields: FormFieldDef[]; entities: Entity[]; value?: FormDef['contentMapping']; onChange: (mapping: NonNullable<FormDef['contentMapping']>) => void }) {
  const mapping = value ?? {}, patch = (next: Partial<NonNullable<FormDef['contentMapping']>>) => onChange({ ...mapping, ...next });
  const entity = entities.find(item => item.uid === mapping.entityUid);
  const mappedField = (name: string) => { const target = mapping.fields?.[name]; return typeof target === 'string' ? target : target?.entityField ?? ''; };
  return <View style={{ gap: 8 }}><StudioBtn onPress={() => patch({ enabled: !mapping.enabled })}><ThemedText>{mapping.enabled ? '✓ ' : ''}Création automatique d’entité (Content Creator)</ThemedText></StudioBtn>{mapping.enabled ? <>
    <ThemedText>Entité cible</ThemedText><View style={{ flexDirection:'row',flexWrap:'wrap' }}>{entities.map(item=><StudioBtn key={item.uid} onPress={()=>patch({entityUid:item.uid})}><ThemedText>{item.displayName}</ThemedText></StudioBtn>)}</View>
    <ChoiceRow options={['Créer','Mettre à jour']} selected={mapping.mode==='update'?'Mettre à jour':'Créer'} onSelect={mode=>patch({mode:mode==='Mettre à jour'?'update':'create'})}/><ChoiceRow options={['Publié','Brouillon']} selected={mapping.targetStatus==='published'?'Publié':'Brouillon'} onSelect={status=>patch({targetStatus:status==='Publié'?'published':'draft'})}/>
    {fields.map(field=><View key={field.name}><ThemedText>{field.label} → Champ fiche cible</ThemedText><ChoiceRow options={entity?.fields.map(item=>item.name)??[]} selected={mappedField(field.name)} onSelect={target=>patch({fields:{...mapping.fields,[field.name]:target}})}/></View>)}
  </>:null}</View>;
}
