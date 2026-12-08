import { View } from 'react-native';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { FormField } from '@/cms/studio/form-field';
import { ThemedText } from '@/components/themed-text';
import type { FormCondition, FormFieldDef } from '@/cms/api/cms-forms-client';

const operators: FormCondition['op'][] = ['eq', 'ne', 'contains', 'notEmpty', 'gt', 'lt', 'in'];
export function FormBranchingEditor({ fields, condition, onChange }: { fields: FormFieldDef[]; condition?: FormCondition; onChange: (condition?: FormCondition) => void }) {
  const set = (patch: Partial<FormCondition>) => onChange({ field: condition?.field ?? '', op: condition?.op ?? 'eq', value: condition?.value ?? '', ...patch });
  return <View style={{ gap: 6 }}><ThemedText type="smallBold">Branchement conditionnel de l’étape</ThemedText>
    <ChoiceRow options={fields.map((field) => field.name)} selected={condition?.field ?? ''} onSelect={(field) => set({ field })} />
    <ChoiceRow options={operators} selected={condition?.op ?? 'eq'} onSelect={(op) => set({ op })} />
    {condition?.op !== 'notEmpty' ? <FormField label="Valeur de branchement" value={String(condition?.value ?? '')} onChangeText={(value) => set({ value })} /> : null}
    {condition ? <ThemedText>Cette étape s’affiche selon la réponse à « {condition.field} ».</ThemedText> : <ThemedText>Sans règle, l’étape est toujours affichée.</ThemedText>}
  </View>;
}
