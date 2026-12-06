import { useCallback, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import type { CmsEntityType } from '../types';
import { cmsAdmin } from '../api/cms-admin-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
export function EntitySettingsBubble({ siteSlug, entity, onSave, onClose }: { siteSlug: string; entity: CmsEntityType; onSave: (body: Record<string, unknown>) => void | Promise<void>; onClose: () => void }) {
  const groups = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listEntityGroups(siteSlug, signal) as Promise<{ items: { id: string; name: string }[] }>, [siteSlug]), `entity-groups:${siteSlug}`);
  const [draftAndPublish, setDraft] = useState(entity.draftAndPublish ?? true); const [i18nEnabled, setI18n] = useState(entity.i18nEnabled ?? false); const [hasGeo, setGeo] = useState(entity.hasGeo);
  const [slugField, setSlug] = useState(entity.slugField ?? ''); const [pathPattern, setPathPattern] = useState(String(entity.pathPattern ?? '/articles/:slug')); const [mainField, setMain] = useState(entity.mainField ?? entity.fields[0]?.name ?? ''); const [groupId, setGroup] = useState(entity.groupId ?? '');
  const [error, setError] = useState('');
  const save = async () => { try { await onSave({ draftAndPublish, i18nEnabled, hasGeo, slugField, mainField, groupId: groupId || null, pathPattern }); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Réglages impossibles à enregistrer.'); } };
  const toggle = (label: string, value: boolean, update: (next: boolean) => void) => <StudioBtn onPress={() => update(!value)}><ThemedText>{label}: {value ? 'Activé' : 'Désactivé'}</ThemedText></StudioBtn>;
  return <GlassSurface><ThemedText type="smallBold">Réglages de {entity.displayName}</ThemedText>{toggle('Brouillon et publication', draftAndPublish, setDraft)}{toggle('Internationalisation', i18nEnabled, setI18n)}{toggle('Géolocalisation', hasGeo, setGeo)}
    <ChoiceRow options={['/articles/:slug', '/:category/:slug']} selected={pathPattern} onSelect={setPathPattern} />
    <FormField label="Champ slug" value={slugField} onChangeText={setSlug} /><FormField label="Champ principal" value={mainField} onChangeText={setMain} />
    <ChoiceRow options={groups.data?.items.map((item) => item.name) ?? []} selected={groups.data?.items.find((item) => item.id === groupId)?.name ?? ''} onSelect={(value) => setGroup(groups.data?.items.find((item) => item.name === value)?.id ?? '')} />
    {groups.error ? <ThemedText accessibilityRole="alert">{groups.error}</ThemedText> : null}{error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><StudioBtn variant="primary" onPress={() => void save()}><ThemedText style={{ color: '#fff' }}>Enregistrer les réglages</ThemedText></StudioBtn><StudioBtn onPress={onClose}><ThemedText>Fermer</ThemedText></StudioBtn></View>
  </GlassSurface>;
}
