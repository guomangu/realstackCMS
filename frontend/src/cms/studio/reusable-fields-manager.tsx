import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { FormField } from './form-field';
import { FIELD_TYPE_LIST } from './field-types';
import { cmsAdmin } from '../api/cms-admin-client';
import { cmsCraft } from '../api/cms-craft-client';
import type { CmsEntityType } from '../types';

type ReusableField = { id: string; name: string; label: string; fieldType: string };
const reusableTypes = FIELD_TYPE_LIST.filter(({ type }) => !['relation', 'component', 'blocks', 'matrix', 'computed'].includes(type));

export function ReusableFieldsManager({ siteSlug, entities, onInstantiated }: { siteSlug: string; entities: CmsEntityType[]; onInstantiated: () => void }) {
  const [fields, setFields] = useState<ReusableField[]>([]), [name, setName] = useState(''), [label, setLabel] = useState('');
  const [fieldType, setFieldType] = useState('string'), [typeOpen, setTypeOpen] = useState(false), [targetUid, setTargetUid] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  useEffect(() => { void cmsCraft.listReusableFields(siteSlug).then(result => setFields(result.items as ReusableField[])).catch(() => setError('Impossible de charger les champs réutilisables.')); }, [siteSlug]);
  const create = async () => {
    setBusy(true); setError(''); setSuccess('');
    try {
      const created = await cmsCraft.createReusableField(siteSlug, { name: name.trim(), label: label.trim(), fieldType, config: {} }) as ReusableField;
      if (!created?.id) throw new Error('Missing reusable field ID');
      setFields(current => [...current, created]); setName(''); setLabel(''); setSuccess(`Champ réutilisable « ${created.label} » créé.`);
    } catch { setError('Impossible de créer ce champ réutilisable. Vérifiez son identifiant et réessayez.'); }
    finally { setBusy(false); }
  };
  const instantiate = async (field: ReusableField) => {
    const target = entities.find(entity => entity.uid === targetUid);
    if (!target) { setError('Choisissez une entité cible avant l’instanciation.'); return; }
    setBusy(true); setError(''); setSuccess('');
    try {
      await cmsAdmin.addField(siteSlug, target.uid, { name: field.name, label: field.label, fieldType: field.fieldType, reusableFieldId: field.id });
      setSuccess(`Champ « ${field.label} » ajouté à ${target.displayName}.`); onInstantiated();
    } catch { setError(`Impossible d’instancier « ${field.label} » dans ${target.displayName}.`); }
    finally { setBusy(false); }
  };
  const selectedType = reusableTypes.find(item => item.type === fieldType)!;
  return <View testID="reusable-fields-manager" style={{ padding: 14, gap: 10, borderWidth: 1, borderColor: '#dfe3e9', borderRadius: 12 }}>
    <ThemedText type="subtitle">Champs réutilisables</ThemedText>
    <FormField label="Identifiant" value={name} onChangeText={setName} placeholder="ex. sous-titre" />
    <FormField label="Libellé" value={label} onChangeText={setLabel} placeholder="ex. Sous-titre" />
    <Pressable testID="reusable-field-type" accessibilityRole="button" accessibilityLabel={`Type de champ : ${selectedType.label}`} accessibilityState={{ expanded: typeOpen }} onPress={() => setTypeOpen(value => !value)}><ThemedText>Type de champ · {selectedType.label}</ThemedText></Pressable>
    {typeOpen ? <View testID="reusable-field-types">{reusableTypes.map(option => <Pressable key={option.type} accessibilityRole="button" accessibilityState={{ selected: option.type === fieldType }} onPress={() => { setFieldType(option.type); setTypeOpen(false); }}><ThemedText>{option.label}</ThemedText></Pressable>)}</View> : null}
    <Pressable testID="reusable-field-create" accessibilityRole="button" disabled={busy || !name.trim() || !label.trim()} onPress={() => void create()}><ThemedText>Créer un champ réutilisable</ThemedText></Pressable>
    <ThemedText>Entité cible</ThemedText>
    {entities.length ? <ScrollView testID="reusable-field-target" horizontal>{entities.map(entity => <Pressable key={entity.uid} testID="reusable-field-target-option" accessibilityRole="button" accessibilityLabel={entity.displayName} accessibilityState={{ selected: targetUid === entity.uid }} onPress={() => setTargetUid(entity.uid)}><ThemedText>{targetUid === entity.uid ? '● ' : ''}{entity.displayName}</ThemedText></Pressable>)}</ScrollView> : <ThemedText>Créez un type de fiche avant de choisir une entité cible.</ThemedText>}
    {fields.map(field => <View key={field.id} testID="reusable-field-item" style={{ paddingVertical: 8, gap: 4 }}><ThemedText>{field.label} · {field.fieldType}</ThemedText><Pressable testID="reusable-field-instantiate" accessibilityRole="button" accessibilityLabel={`Instancier ${field.label}`} accessibilityState={{ disabled: busy || !targetUid }} disabled={busy || !targetUid} onPress={() => void instantiate(field)}><ThemedText>Instancier {field.label}</ThemedText></Pressable></View>)}
    {error ? <ThemedText testID="reusable-fields-error" accessibilityRole="alert">{error}</ThemedText> : null}
    {success ? <ThemedText testID="reusable-fields-success" accessibilityLiveRegion="polite">{success}</ThemedText> : null}
  </View>;
}
