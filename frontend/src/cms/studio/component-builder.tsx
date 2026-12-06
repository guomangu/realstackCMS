import { useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { StyleSheet, View } from 'react-native';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { FIELD_TYPE_LIST } from './field-types';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

export interface ComponentFieldDraft { name: string; label: string; fieldType: string; required: boolean }
export function ComponentBuilder({ initial, onSave }: { initial?: { uid: string; displayName: string; category?: string; fields: ComponentFieldDraft[] }; onSave: (body: { uid: string; displayName: string; category: string; fields: ComponentFieldDraft[] }) => void }) {
  const [uid, setUid] = useState(initial?.uid ?? ''); const [displayName, setDisplayName] = useState(initial?.displayName ?? ''); const [category, setCategory] = useState(initial?.category ?? 'contenu');
  const [fields, setFields] = useState<ComponentFieldDraft[]>(initial?.fields ?? []); const [fieldName, setFieldName] = useState('');
  const [fieldLabel, setFieldLabel] = useState(''); const [fieldType, setFieldType] = useState('string');
  const [fieldRequired, setFieldRequired] = useState(false);
  const addField = () => { if (!fieldName.trim()) return; setFields([...fields, { name: fieldName.trim(), label: fieldLabel.trim() || fieldName.trim(), fieldType, required: fieldRequired }]); setFieldName(''); setFieldLabel(''); setFieldRequired(false); };
  return <>
    <FormField label="Identifiant UID" value={uid} onChangeText={setUid} placeholder="hero" />
    <FormField label="Nom affiché" value={displayName} onChangeText={setDisplayName} />
    <FormField label="Catégorie" value={category} onChangeText={setCategory} />
    <ThemedText type="smallBold">Champs du composant</ThemedText>
    {fields.map((field, index) => <View key={`${field.name}-${index}`} style={styles.row}><ThemedText>{field.label} · {field.fieldType}</ThemedText><StudioBtn onPress={() => setFields(fields.map((item, i) => i === index ? { ...item, required: !item.required } : item))}><ThemedText>Requis : {field.required ? 'oui' : 'non'}</ThemedText></StudioBtn><StudioBtn accessibilityRole="button" onPress={() => setFields(fields.filter((_, i) => i !== index))}><ThemedText>Supprimer</ThemedText></StudioBtn></View>)}
    <FormField label="Nom du champ" value={fieldName} onChangeText={setFieldName} />
    <FormField label="Libellé du champ" value={fieldLabel} onChangeText={setFieldLabel} />
    <ChoiceRow options={FIELD_TYPE_LIST.map((item) => item.label)} selected={FIELD_TYPE_LIST.find((item) => item.type === fieldType)?.label ?? ''} onSelect={(label) => setFieldType(FIELD_TYPE_LIST.find((item) => item.label === label)?.type ?? 'string')} />
    <StudioBtn onPress={() => setFieldRequired(!fieldRequired)}><ThemedText>Champ requis : {fieldRequired ? 'oui' : 'non'}</ThemedText></StudioBtn>
    <StudioBtn accessibilityRole="button" onPress={addField}><ThemedText>+ Ajouter un champ</ThemedText></StudioBtn>
    <StudioBtn accessibilityRole="button" disabled={!uid.trim() || !displayName.trim()} onPress={() => onSave({ uid: uid.trim(), displayName: displayName.trim(), category, fields })}><ThemedText>{initial ? 'Enregistrer le composant' : 'Créer le composant'}</ThemedText></StudioBtn>
  </>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two } });
