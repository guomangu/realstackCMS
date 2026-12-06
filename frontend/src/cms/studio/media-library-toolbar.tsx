import { useCallback, useState } from 'react';
import { StudioBtn, studioButtonStyles } from './studio-btn';
import { View } from 'react-native';
import { cmsMedia } from '../api/cms-media-client';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { ThemedText } from '@/components/themed-text';
export function MediaLibraryToolbar({ siteSlug, selected, onFilter, onBulkDone }: { siteSlug: string; selected: string[]; onFilter: (query: string, kind: string, folderId: string, sort: string) => void; onBulkDone: () => void }) {
  const [query, setQuery] = useState(''); const [kind, setKind] = useState('Tous'); const [folder, setFolder] = useState('Tous les dossiers'); const [name, setName] = useState(''); const [sort, setSort] = useState('Nom'); const [error, setError] = useState('');
  const folders = useCmsQuery(useCallback((signal: AbortSignal) => cmsMedia.folders(siteSlug, signal), [siteSlug]), `media-folders:${siteSlug}`);
  const changed = (q: string, k: string, f: string, order = sort) => { setQuery(q); setKind(k); setFolder(f); setSort(order); onFilter(q, k, f === 'Tous les dossiers' ? '' : folders.data?.items.find((item) => item.name === f)?.id ?? '', order); };
  const run = async (task: () => Promise<unknown>) => { try { await task(); setError(''); folders.reload(); onBulkDone(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action média impossible.'); } };
  const create = () => { if (!name.trim()) return; void run(async () => { await cmsMedia.createFolder(siteSlug, name.trim()); setName(''); }); };
  const bulkMove = () => { const id = folders.data?.items.find((item) => item.name === folder)?.id; if (id) void run(() => cmsMedia.bulkMove(siteSlug, selected, id)); else setError('Choisissez un dossier de destination.'); };
  const bulkDelete = () => void run(() => cmsMedia.bulkDelete(siteSlug, selected));
  const folderId = folders.data?.items.find((item) => item.name === folder)?.id;
  const rename = () => { const next = typeof window !== 'undefined' ? window.prompt('Nom du dossier', folder) : null; if (folderId && next?.trim()) void run(() => cmsMedia.patchFolder(siteSlug, folderId, { name: next.trim() })); };
  const remove = () => { if (folderId) void run(() => cmsMedia.deleteFolder(siteSlug, folderId)); };
  return <View style={{ gap: 8 }}><FormField label="Rechercher des médias" value={query} onChangeText={(value) => changed(value, kind, folder)} /><ChoiceRow options={['Tous', 'Images', 'Fichiers']} selected={kind} onSelect={(value) => changed(query, value, folder)} /><ChoiceRow options={['Tous les dossiers', ...(folders.data?.items ?? []).map((item) => item.name)]} selected={folder} onSelect={(value) => changed(query, kind, value)} /><ChoiceRow options={['Nom', 'Plus récent']} selected={sort} onSelect={(value) => changed(query, kind, folder, value)} />
    <FormField label="Nouveau dossier" value={name} onChangeText={setName} /><StudioBtn variant="primary" disabled={!name.trim()} onPress={create}><ThemedText style={{ color: '#fff' }}>Créer le dossier</ThemedText></StudioBtn>
    {folder !== 'Tous les dossiers' ? <View style={studioButtonStyles.rowWrap}><StudioBtn onPress={rename}><ThemedText>Renommer le dossier</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={remove}><ThemedText>Supprimer le dossier</ThemedText></StudioBtn></View> : null}
    {selected.length ? <View style={studioButtonStyles.rowWrap}><StudioBtn onPress={bulkMove}><ThemedText>Déplacer {selected.length} vers {folder}</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={bulkDelete}><ThemedText>Supprimer sélection</ThemedText></StudioBtn></View> : null}
    {folders.error || error ? <ThemedText accessibilityRole="alert">{error || folders.error}</ThemedText> : null}
  </View>;
}
