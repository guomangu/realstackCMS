import { useEffect, useRef, useState } from 'react';
import { Modal, View } from 'react-native';
import { StudioBtn } from './studio-btn';
import { FormField } from './form-field';
import { ThemedText } from '@/components/themed-text';
import { CmsMediaItem, cmsMedia, resolveMediaUrl } from '../api/cms-media-client';
import { FocalSrcsetPreview } from '@/cms/renderer/focal-srcset-preview';
import { AssetImageEditorModal } from './asset-image-editor-modal';
export function MediaDetailModal({ siteSlug, item, onClose, onSaved }: { siteSlug: string; item: CmsMediaItem | null; onClose: () => void; onSaved: () => void }) {
  const [editor,setEditor]=useState(false);const [filename, setFilename] = useState(item?.filename ?? ''); const [altText, setAlt] = useState(item?.altText ?? ''); const [caption, setCaption] = useState(item?.caption ?? ''); const [focalX, setFocalX] = useState(String(item?.focalX ?? .5)); const [focalY, setFocalY] = useState(String(item?.focalY ?? .5)); const [error, setError] = useState('');
  const replacementInput = useRef<HTMLInputElement | null>(null);
  useEffect(() => () => { replacementInput.current?.remove(); }, []);
  if (!item) return null;
  const run = async (task: () => Promise<unknown>) => { try { await task(); setError(''); onSaved(); return true; } catch (reason) { setError(reason instanceof Error ? reason.message : 'Mise à jour impossible.'); return false; } };
  const save = async () => { const saved = await run(async () => { await cmsMedia.patch(siteSlug, item.id, { filename, altText, caption }); await cmsMedia.setFocal(siteSlug, item.id, Number(focalX), Number(focalY)); }); if (saved) onClose(); };
  const mediaUrl=resolveMediaUrl(item.url);
  const copy = async () => { try { if (!navigator.clipboard) throw new Error('Presse-papiers indisponible.'); await navigator.clipboard.writeText(mediaUrl); setError('URL copiée.'); } catch { setError('Copie de l’URL impossible.'); } };
  const replace = () => { if (typeof document === 'undefined') return; replacementInput.current?.remove(); const input = document.createElement('input'); input.type = 'file'; input.style.display = 'none';
    const cleanup = () => { input.remove(); if (replacementInput.current === input) replacementInput.current = null; };
    input.addEventListener('change', () => { const file = input.files?.[0]; cleanup(); if (file) void run(() => cmsMedia.replace(siteSlug, item.id, file)); }, { once: true });
    input.addEventListener('cancel', cleanup, { once: true }); replacementInput.current = input;
    try { document.body.append(input); input.click(); } catch { cleanup(); setError('Sélection du fichier impossible.'); }
  };
  if (editor) return <AssetImageEditorModal visible url={mediaUrl} altText={altText} onClose={()=>setEditor(false)} onSave={edit=>void run(()=>cmsMedia.patch(siteSlug,item.id,{altText:edit.altText,imageEdit:edit}))}/>;
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'center', padding: 18, backgroundColor: '#0008' }}><View style={{ backgroundColor: 'white', padding: 20, gap: 10 }}>
    <ThemedText type="smallBold">Détails du média</ThemedText><FormField label="Nom du fichier" value={filename} onChangeText={setFilename} /><FormField label="Texte alternatif" value={altText} onChangeText={setAlt} /><FormField label="Légende" value={caption} onChangeText={setCaption} /><FormField label="Point focal X" value={focalX} onChangeText={setFocalX} keyboardType="numeric" /><FormField label="Point focal Y" value={focalY} onChangeText={setFocalY} keyboardType="numeric" /><FocalSrcsetPreview url={mediaUrl} focalX={Number(focalX)} focalY={Number(focalY)}/>
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><StudioBtn onPress={replace}><ThemedText>Remplacer le fichier</ThemedText></StudioBtn><StudioBtn onPress={()=>setEditor(true)}><ThemedText>Éditer l’image</ThemedText></StudioBtn><StudioBtn onPress={() => void copy()}><ThemedText>Copier l’URL</ThemedText></StudioBtn><StudioBtn variant="primary" onPress={() => void save()}><ThemedText style={{ color: '#fff' }}>Enregistrer</ThemedText></StudioBtn><StudioBtn onPress={onClose}><ThemedText>Fermer</ThemedText></StudioBtn></View>
  </View></View></Modal>;
}
