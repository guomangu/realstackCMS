import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { FormField } from '@/cms/studio/form-field';
import { ThemedText } from '@/components/themed-text';
import type { FormCondition, FormFieldDef } from '@/cms/api/cms-forms-client';

const operators: FormCondition['op'][] = ['eq', 'ne', 'contains', 'notEmpty', 'gt', 'lt', 'in'];
const operatorLabels: Record<FormCondition['op'], string> = { eq: 'est égal à', ne: 'est différent de', contains: 'contient', notEmpty: 'n’est pas vide', gt: 'est supérieur à', lt: 'est inférieur à', in: 'est dans la liste' };
export function FormBranchingEditor({ fields, condition, onChange }: { fields: FormFieldDef[]; condition?: FormCondition; onChange: (condition?: FormCondition) => void }) {
  const set = (patch: Partial<FormCondition>) => onChange({ field: condition?.field ?? '', op: condition?.op ?? 'eq', value: condition?.value ?? '', ...patch });
  return <View style={{ gap: 6 }}><ThemedText type="smallBold">Branchement conditionnel de l’étape</ThemedText>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{fields.map((field) => <StudioBtn key={field.name} onPress={() => set({ field: field.name })}><ThemedText>{condition?.field === field.name ? '✓ ' : ''}{field.label || field.name}</ThemedText></StudioBtn>)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{operators.map((op) => <StudioBtn key={op} onPress={() => set({ op })}><ThemedText>{condition?.op === op ? '✓ ' : ''}{operatorLabels[op]}</ThemedText></StudioBtn>)}</View>
    {condition?.op !== 'notEmpty' ? <FormField label="Valeur de branchement" value={String(condition?.value ?? '')} onChangeText={(value) => set({ value })} /> : null}
    {condition ? <ThemedText>Cette étape s’affiche selon la réponse à « {condition.field} ».</ThemedText> : <ThemedText>Sans règle, l’étape est toujours affichée.</ThemedText>}
  </View>;
}
