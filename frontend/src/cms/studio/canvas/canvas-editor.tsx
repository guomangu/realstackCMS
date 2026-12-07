import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FormField } from '@/cms/studio/form-field';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { NodeTree } from './node-tree';
import { PropsInspector } from './props-inspector';
import { CanvasPalette } from './palette';
import { CANVAS_COMPONENTS } from './catalog';
import { MediaPickerModal } from '../media-picker-modal';
import type { CmsMediaItem } from '@/cms/api/cms-media-client';
import { cmsCanvas } from '@/cms/api/cms-canvas-client';
import { CanvasRenderer } from '@/cms/renderer/canvas-renderer';
import type { CanvasNode, CanvasPattern, ComponentContract } from '@/cms/types-canvas';
import { StudioModePreviewBar, StudioPreviewSurface, modePreviewSurfaceStyle, type StudioPreviewMode } from './studio-mode-preview';
export function CanvasEditor({ siteSlug, initial, contracts, patterns = [], fields, onSave, allowed = [], entities = [] }: { siteSlug: string; initial: CanvasNode[]; contracts: ComponentContract[]; patterns?: CanvasPattern[]; fields: string[]; entities?: string[]; onSave: (tree: CanvasNode[]) => Promise<void>; allowed?: string[] }) {
  const [viewport, setViewport] = useState('Bureau'); const [previewMode,setPreviewMode]=useState<StudioPreviewMode>('Site actif'); const [tree, setTree] = useState(initial); const [history, setHistory] = useState<CanvasNode[][]>([]); const [future, setFuture] = useState<CanvasNode[][]>([]); const [prompt, setPrompt] = useState(''); const [selected, setSelected] = useState<CanvasNode | null>(null); const [error, setError] = useState(''); const [mediaOpen, setMediaOpen] = useState(false); const [previewTree, setPreviewTree] = useState<CanvasNode[]>(initial);
  const changeTree = (next: CanvasNode[]) => { setHistory((items) => [...items, tree]); setFuture([]); setTree(next); };
  const undo = () => { if (!history.length) return; setFuture([...future, tree]); setTree(history[history.length - 1]); setHistory(history.slice(0, -1)); };
  const redo = () => { if (!future.length) return; setHistory([...history, tree]); setTree(future[future.length - 1]); setFuture(future.slice(0, -1)); };
  const generateAi = async () => { try { const result = await cmsCanvas.generateCanvas(siteSlug, { prompt, entityUid: typeof selected?.props?.entityUid === 'string' ? selected.props.entityUid : undefined }); changeTree([...tree, ...result.tree]); setError('Section générée.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Génération impossible.'); } };
  const preview = async () => { try { const result = await cmsCanvas.preview(siteSlug, tree); setPreviewTree(result.tree); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Aperçu impossible.'); } };
  const savePattern = async () => { try { await cmsCanvas.savePattern(siteSlug, { name: `Pattern ${Date.now()}`, tree }); setError('Pattern sauvegardé.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Sauvegarde du pattern impossible.'); } };
  const save = async () => { try { await cmsCanvas.validate(siteSlug, tree); await onSave(tree); setError('Canvas enregistré.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Enregistrement impossible.'); } };
  const allowedTypes = (selected?.props?.allowedComponents as string[] | undefined) ?? allowed;
  const rawContract = selected ? [...CANVAS_COMPONENTS, ...contracts].find((item) => item.type === selected.type) : undefined;
  const contract = rawContract ? { ...rawContract, props: rawContract.props ?? Object.fromEntries(Object.entries(rawContract.propsSchema ?? {}).map(([k, t]) => [k, { type: String(t) }])) } : undefined;
  const update = (node: CanvasNode) => { changeTree(replace(tree, node)); setSelected(node); };
  return <View style={{ gap: 12 }}><GlassSurface><ThemedText type="smallBold">Arbre des calques</ThemedText><NodeTree nodes={tree} onChange={changeTree} onInspect={setSelected} onSavePattern={(node) => void cmsCanvas.savePattern(siteSlug, { name: node.type, tree: [node] }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Sauvegarde du pattern impossible.'))} /><StudioBtn onPress={() => changeTree([...tree, { id: `slot-${Date.now()}`, type: 'Slot', slots: { items: [] } }])}><ThemedText>+ Ajouter une section</ThemedText></StudioBtn><StudioBtn onPress={() => void savePattern()}><ThemedText>Sauvegarder comme Pattern</ThemedText></StudioBtn></GlassSurface>
    <GlassSurface><ThemedText type="smallBold">Palette de composants</ThemedText><CanvasPalette add={(node) => changeTree([...tree, node])} saved={contracts} patterns={patterns} allowed={allowedTypes} /></GlassSurface>
    {selected ? <GlassSurface><PropsInspector node={selected} contract={contract} onChange={update} fields={fields} entities={entities} loop={selected.type === 'ContentCard'} onMedia={() => setMediaOpen(true)} /><MediaPickerModal siteSlug={siteSlug} visible={mediaOpen} onClose={() => setMediaOpen(false)} onSelect={(asset: CmsMediaItem) => { if (selected) update({ ...selected, props: { ...selected.props, image: asset.url, mediaId: asset.id, ...(selected.props?.alt ? {} : { alt: asset.altText || asset.filename }) } }); }} /></GlassSurface> : null}
    <FormField label="Décrire la section IA" value={prompt} onChangeText={setPrompt} placeholder="Ex. Une section témoignages" /><StudioBtn onPress={() => void generateAi()}><ThemedText>Générer une section IA</ThemedText></StudioBtn>{history.length ? <StudioBtn onPress={undo}><ThemedText>Annuler</ThemedText></StudioBtn> : null}{future.length ? <StudioBtn onPress={redo}><ThemedText>Rétablir</ThemedText></StudioBtn> : null}
    <StudioBtn onPress={() => void preview()}><ThemedText>Aperçu en direct</ThemedText></StudioBtn><ChoiceRow options={['Bureau', 'Tablette', 'Mobile']} selected={viewport} onSelect={setViewport} /><StudioModePreviewBar mode={previewMode} onChange={setPreviewMode}/><View testID="canvas-preview-frame" style={StyleSheet.flatten([{ width:'100%', maxWidth: viewport === 'Mobile' ? 390 : viewport === 'Tablette' ? 768 : undefined, padding:12 },modePreviewSurfaceStyle(previewMode)])}><StudioPreviewSurface mode={previewMode}><CanvasRenderer nodes={previewTree} siteSlug={siteSlug} /></StudioPreviewSurface></View><StudioBtn variant="primary" onPress={() => void save()}><ThemedText style={{ color: '#fff' }}>Enregistrer le Canvas</ThemedText></StudioBtn>{error ? <ThemedText accessibilityRole={error.includes('impossible') ? 'alert' : undefined}>{error}</ThemedText> : null}</View>;
}
function replace(nodes: CanvasNode[], target: CanvasNode): CanvasNode[] { return nodes.map((node) => node.id === target.id ? target : { ...node, slots: Object.fromEntries(Object.entries(node.slots ?? {}).map(([key, children]) => [key, replace(children, target)])) }); }
