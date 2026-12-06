import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { StudioBtn, studioButtonStyles } from './studio-btn';
import type { CmsEntityType } from '../types';
type Group = { id: string; name: string; uid?: string };
export function EntityFoldersPanel({ siteSlug, entities, onFilter, onChanged }: { siteSlug: string; entities: CmsEntityType[]; onFilter: (query: string, group: string) => void; onChanged: () => void }) {
  const [query, setQuery] = useState(''); const [group, setGroup] = useState('Tous'); const [name, setName] = useState(''); const [entityUid, setEntityUid] = useState(entities[0]?.uid ?? ''); const [error, setError] = useState('');
  const groups = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listEntityGroups(siteSlug, signal) as Promise<{ items: Group[] }>, [siteSlug]), `entity-groups:${siteSlug}`);
  const run = async (task: () => Promise<unknown>) => { try { await task(); setError(''); groups.reload(); onChanged(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action impossible.'); } };
  const updateFilter = (q: string, g: string) => { setQuery(q); setGroup(g); onFilter(q, g === 'Tous' ? 'Tous' : groups.data?.items.find((item) => item.name === g)?.id ?? g); };
  const selectedFolder = groups.data?.items.find((item) => item.name === group);
  const assignedGroup = groups.data?.items.find((item) => item.id === entities.find((entry) => entry.uid === entityUid)?.groupId)?.name ?? 'Aucun dossier';
  return <GlassSurface><ThemedText type="smallBold">Rechercher et classer</ThemedText>
    <FormField label="Rechercher une entité" value={query} onChangeText={(value) => updateFilter(value, group)} />
    <ChoiceRow options={['Tous', ...(groups.data?.items ?? []).map((item) => item.name)]} selected={group} onSelect={(value) => updateFilter(query, value)} />
    <FormField label="Nouveau dossier" value={name} onChangeText={setName} />
    <StudioBtn variant="primary" disabled={!name.trim()} onPress={() => void run(async () => { await cmsAdmin.createEntityGroup(siteSlug, { name: name.trim() }); setName(''); })}><ThemedText style={{ color: '#fff' }}>Créer le dossier</ThemedText></StudioBtn>
    <ChoiceRow options={entities.map((item) => item.uid)} selected={entityUid} onSelect={setEntityUid} />
    <ChoiceRow options={['Aucun dossier', ...(groups.data?.items ?? []).map((item) => item.name)]} selected={assignedGroup} onSelect={(value) => { const entity = entities.find((item) => item.uid === entityUid); if (entity) void run(() => cmsAdmin.patchEntityType(siteSlug, entity.uid, { groupId: groups.data?.items.find((item) => item.name === value)?.id ?? null })); }} />
    {selectedFolder ? <View style={studioButtonStyles.rowWrap}><StudioBtn onPress={() => { const next = typeof window !== 'undefined' ? window.prompt('Nom du dossier', selectedFolder.name) : null; if (next?.trim()) void run(() => cmsAdmin.patchEntityGroup(siteSlug, selectedFolder.id, { name: next.trim() })); }}><ThemedText>Renommer</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={() => void run(() => cmsAdmin.deleteEntityGroup(siteSlug, selectedFolder.id))}><ThemedText>Supprimer</ThemedText></StudioBtn></View> : null}
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
  </GlassSurface>;
}
