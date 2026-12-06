import { useCallback, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { Modal, ScrollView, View } from 'react-native';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { cmsMedia, type CmsMediaItem } from '../api/cms-media-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { ThemedText } from '@/components/themed-text';
import { GlassSurface } from '@/components/glass-surface';
export function MediaPickerModal({ siteSlug, visible, onSelect, onClose }: { siteSlug: string; visible: boolean; onSelect: (asset: CmsMediaItem) => void; onClose: () => void }) {
  const [query, setQuery] = useState(''); const [kind, setKind] = useState('Tous'); const [folder, setFolder] = useState('Tous les dossiers');
  const media = useCmsQuery(useCallback((signal: AbortSignal) => cmsMedia.list(siteSlug, signal), [siteSlug]), `media-picker:${siteSlug}`);
  const folders = useCmsQuery(useCallback((signal: AbortSignal) => cmsMedia.folders(siteSlug, signal), [siteSlug]), `media-folders:${siteSlug}`);
  const items = (media.data?.items ?? []).filter((asset) => asset.filename.toLowerCase().includes(query.toLowerCase()) && (kind === 'Tous' || (kind === 'Images' ? asset.mimeType.startsWith('image/') : !asset.mimeType.startsWith('image/'))) && (folder === 'Tous les dossiers' || asset.folderId === folders.data?.items.find((item) => item.name === folder)?.id));
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'center', padding: 18, backgroundColor: '#0008' }}><GlassSurface><ThemedText type="smallBold">Choisir un média</ThemedText><FormField label="Rechercher un fichier" value={query} onChangeText={setQuery} /><ChoiceRow options={['Tous', 'Images', 'Fichiers']} selected={kind} onSelect={setKind} /><ChoiceRow options={['Tous les dossiers', ...(folders.data?.items ?? []).map((item) => item.name)]} selected={folder} onSelect={setFolder} /><ScrollView>{media.error || folders.error ? <ThemedText accessibilityRole="alert">{media.error || folders.error}</ThemedText> : null}{items.map((asset) => <StudioBtn key={asset.id} onPress={() => { onSelect(asset); onClose(); }}><ThemedText>{asset.filename}</ThemedText></StudioBtn>)}</ScrollView><StudioBtn onPress={onClose}><ThemedText>Fermer</ThemedText></StudioBtn></GlassSurface></View></Modal>;
}
