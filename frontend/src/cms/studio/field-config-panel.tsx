import { useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { ThemedText } from '@/components/themed-text';
import type { CmsField } from '../types';
import { FIELD_TYPE_CATEGORIES } from './field-types';
import { confirmDiscardChanges, useUnsavedGuard } from './use-unsaved-guard';

type Config = CmsField & { uniqueValue?: boolean; localized?: boolean; validationRules?: Record<string, unknown>; componentUid?: string; allowedComponents?: string[] };
export function FieldConfigPanel({ field, components = [], fields = [], onSave, onCancel }: { field?: Config; components?: string[]; fields?: string[]; onSave: (value: Config) => void | Promise<void>; onCancel?: () => void }) {
  const [name, setName] = useState(field?.name ?? ''); const [label, setLabel] = useState(field?.label ?? '');
  const [type, setType] = useState(field?.fieldType ?? 'string'); const [required, setRequired] = useState(field?.required ?? false);
  const [unique, setUnique] = useState(field?.uniqueValue ?? false); const [localized, setLocalized] = useState(field?.localized ?? false); const [privateValue, setPrivateValue] = useState(field?.private ?? false);
  const [advanced, setAdvanced] = useState(false); const [rules, setRules] = useState(field?.validationRules ?? {});
  const [category, setCategory] = useState(FIELD_TYPE_CATEGORIES[0].category);
  const [options, setOptions] = useState(((rules.enumValues as string[] | undefined) ?? []).join(', ')); const toggle = (title: string, value: boolean, update: (next: boolean) => void) => <StudioBtn onPress={() => update(!value)}><ThemedText>{title}: {value ? 'Oui' : 'Non'}</ThemedText></StudioBtn>;
  const rule = (key: string) => String(rules[key] ?? ''); const setRule = (key: string, value: string) => setRules({ ...rules, [key]: value });
  const dirty = field ? name !== field.name || label !== field.label || type !== field.fieldType || required !== field.required || unique !== (field.uniqueValue ?? false) || localized !== (field.localized ?? false) || privateValue !== (field.private ?? false) || JSON.stringify(rules) !== JSON.stringify(field.validationRules ?? {}) : Boolean(name || label);
  const [error, setError] = useState(''); useUnsavedGuard(dirty);
  const save = async () => { try { await onSave({ ...(field ?? { required: false }), name: name.trim(), label: label.trim() || name.trim(), fieldType: type, required, uniqueValue: unique, localized, private: privateValue, validationRules: { ...rules, ...(type === 'enum' ? { enumValues: options.split(',').map((item) => item.trim()).filter(Boolean), options: options.split(',').map((item) => item.trim()).filter(Boolean) } : {}), ...(type === 'slug' ? { slugField: rules.slugField } : {}) }, componentUid: String(rules.componentUid ?? ''), allowedComponents: rule('allowedComponents').split(',').map((item) => item.trim()).filter(Boolean) }); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Enregistrement du champ impossible.'); } };
  return <View style={{ gap: 8 }}>
    <FormField label="Identifiant" value={name} onChangeText={setName} editable={!field} />
    <FormField label="Libellé" value={label} onChangeText={setLabel} />
    <ChoiceRow options={FIELD_TYPE_CATEGORIES.map((item) => item.category)} selected={category} onSelect={setCategory} />
    <ChoiceRow options={FIELD_TYPE_CATEGORIES.find((item) => item.category === category)?.fields.map((item) => item.type) ?? []} selected={type} onSelect={setType} />
    {toggle('Obligatoire', required, setRequired)}{toggle('Unique', unique, setUnique)}{toggle('Localisé', localized, setLocalized)}{toggle('Privé', privateValue, setPrivateValue)}
    <StudioBtn onPress={() => setAdvanced(!advanced)}><ThemedText>{advanced ? 'Masquer' : 'Options avancées'}</ThemedText></StudioBtn>
    {advanced ? <>
      {['minLength', 'maxLength', 'min', 'max', 'pattern', 'defaultValue'].map((key) => <FormField key={key} label={key} value={rule(key)} onChangeText={(value) => setRule(key, value)} />)}
      {type === 'enum' ? <FormField label="Options (virgules)" value={options} onChangeText={setOptions} /> : null}
      {type === 'slug' ? <ChoiceRow options={fields} selected={rule('slugField')} onSelect={(value) => setRule('slugField', value)} /> : null}
      {type === 'component' ? <ChoiceRow options={components} selected={String(field?.componentUid ?? '')} onSelect={(value) => setRule('componentUid', value)} /> : null}
      {type === 'blocks' ? <FormField label="Composants autorisés (virgules)" value={rule('allowedComponents')} onChangeText={(value) => setRule('allowedComponents', value)} /> : null}
    </> : null}
    <StudioBtn variant="primary" disabled={!name.trim()} onPress={() => void save()}><ThemedText style={{ color: '#fff' }}>Enregistrer le champ</ThemedText></StudioBtn>
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
    {onCancel ? <StudioBtn onPress={() => { if (!dirty || confirmDiscardChanges()) onCancel(); }}><ThemedText>Annuler</ThemedText></StudioBtn> : null}
  </View>;
}
