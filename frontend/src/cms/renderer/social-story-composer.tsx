import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ThemedText } from '@/components/themed-text';
import { cmsSocialStories, type StoryUploadFile } from '@/cms/api/cms-social-stories-client';

const MAX_BYTES = 10 * 1024 * 1024;
const RASTER_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function SocialStoryComposer({ siteSlug, jwt, onPublished }: { siteSlug: string; jwt: string; onPublished: () => void }) {
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null), [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const busyRef = useRef(false);
  const choose = async () => {
    setError(''); setSuccess('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
      if (result.canceled) return;
      const next = result.assets[0];
      if (!next || !rasterType(next)) { setError('Choisissez une image JPEG, PNG, WebP ou GIF.'); return; }
      if (next.fileSize && next.fileSize > MAX_BYTES) { setError('La photo doit peser au maximum 10 Mo.'); return; }
      setAsset(next);
    } catch { setError('La sélection de photo a échoué. Réessayez.'); }
  };
  const publish = async () => {
    if (!asset || busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(''); setSuccess('');
    try {
      await cmsSocialStories.create(siteSlug, jwt, uploadFile(asset), caption);
      setAsset(null); setCaption(''); setSuccess('Story publiée. Elle expirera dans 24 heures.'); onPublished();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'La story n’a pas pu être publiée.'); }
    finally { busyRef.current = false; setBusy(false); }
  };
  return <View style={styles.root}>
    <Pressable accessibilityRole="button" disabled={busy} onPress={() => void choose()} style={styles.primary}>
      <ThemedText style={styles.primaryText}>{asset ? 'Changer la photo' : 'Ajouter une story photo'}</ThemedText>
    </Pressable>
    {asset ? <View style={styles.form}><Image source={{ uri: asset.uri }} accessibilityLabel="Aperçu de la photo sélectionnée" style={styles.preview}/>
      <TextInput accessibilityLabel="Légende de la story" placeholder="Ajouter une légende (facultatif)" value={caption} onChangeText={setCaption} maxLength={500} multiline style={styles.caption}/>
      <View style={styles.actions}><Pressable accessibilityRole="button" disabled={busy} onPress={() => { setAsset(null); setCaption(''); setError(''); }}><ThemedText>Annuler</ThemedText></Pressable>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void publish()} style={[styles.primary, busy ? styles.disabled : null]}><ThemedText style={styles.primaryText}>{busy ? 'Publication…' : 'Publier la story'}</ThemedText></Pressable></View>
    </View> : null}
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
    {success ? <ThemedText accessibilityRole="status">{success}</ThemedText> : null}
  </View>;
}

function rasterType(asset: ImagePicker.ImagePickerAsset): string | null {
  const mime = asset.mimeType?.toLowerCase() ?? asset.file?.type.toLowerCase();
  if (mime && RASTER_TYPES.includes(mime)) return mime;
  const ext = (asset.fileName ?? asset.uri).split('.').pop()?.toLowerCase();
  return ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' } as Record<string, string>)[ext ?? ''] ?? null;
}

function uploadFile(asset: ImagePicker.ImagePickerAsset): StoryUploadFile {
  if (asset.file) return asset.file;
  const type = rasterType(asset) ?? 'image/jpeg';
  return { uri: asset.uri, name: asset.fileName ?? `story.${type.split('/')[1]}`, type };
}

const styles = StyleSheet.create({ root: { gap: 10 }, primary: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#c13584' }, primaryText: { color: '#fff', fontWeight: '700' }, form: { gap: 10, padding: 12, borderWidth: 1, borderColor: '#e7e5e4', borderRadius: 12 }, preview: { width: '100%', height: 220, borderRadius: 8, backgroundColor: '#e7e5e4', resizeMode: 'contain' }, caption: { minHeight: 72, padding: 10, borderWidth: 1, borderColor: '#d6d3d1', borderRadius: 8, textAlignVertical: 'top' }, actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, disabled: { opacity: 0.6 } });
