import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { CodeContractBuilder, type CodeProp, type CodeSlot } from '@/cms/studio/code-contract-builder';
import { CodePreview } from '@/cms/studio/code-preview';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsCanvas } from '@/cms/api/cms-canvas-client';
import { ThemedText } from '@/components/themed-text';
type SavedComponent = { uid?: string; type: string; name?: string; label?: string; codeTemplate?: string; kind?: string };
export default function CodeComponentsScreen() {
  const slug = useStudioSiteSlug();
  const saved = useCmsQuery(useCallback((signal: AbortSignal) => cmsCanvas.components(slug, signal), [slug]), `code-components:${slug}`);
  const [uid, setUid] = useState('custom/banner'), [label, setLabel] = useState('Bannière personnalisée');
  const [code, setCode] = useState("document.getElementById('root').textContent='Mon composant';");
  const [contract, setContract] = useState({ props: [] as CodeProp[], slots: [] as CodeSlot[] });
  const [error, setError] = useState(''), [serverPreview, setServerPreview] = useState('');
  const components = (saved.data?.items ?? []) as SavedComponent[];
  const custom = components.filter(item => { const id = item.uid ?? item.type; return item.kind === 'code' || (!id.startsWith('ui.') && !id.startsWith('core.')); });
  const select = (item: SavedComponent) => { const id = item.uid ?? item.type; setUid(id); setLabel(item.name ?? item.label ?? id); setCode(item.codeTemplate ?? ''); setServerPreview(''); void cmsCanvas.previewComponent(slug, id).then(result => setServerPreview(`${result.html}\n${result.css}`)).catch(() => {}); };
  const remove = async (item: SavedComponent) => { try { await cmsCanvas.deleteComponent(slug, item.uid ?? item.type); saved.reload(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Suppression impossible.'); } };
  const publish = async () => { try { await cmsCanvas.saveComponent(slug, { uid, name: label, category: 'Code Lab', kind: 'code', propsSchema: Object.fromEntries(contract.props.map(p => [p.name, p.type])), slotsSchema: Object.fromEntries(contract.slots.map(s => [s.name, { allowedComponents: ['*'] }])), codeTemplate: code, isPublished: true }); setError('Publié dans la palette.'); saved.reload(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Publication impossible.'); } };
  return <ScreenShell title="Lab des composants code"><ThemedText type="smallBold">Composants personnalisés publiés</ThemedText><View>{custom.map(item => <View key={item.uid ?? item.type}><StudioBtn onPress={() => select(item)}><ThemedText>{item.name ?? item.label ?? item.uid ?? item.type}</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={() => void remove(item)}><ThemedText>Supprimer {item.name ?? item.uid ?? item.type}</ThemedText></StudioBtn></View>)}</View>{serverPreview ? <ThemedText>{serverPreview}</ThemedText> : null}<FormField label="Identifiant UID" value={uid} onChangeText={setUid} /><FormField label="Nom affiché" value={label} onChangeText={setLabel} /><CodeContractBuilder onChange={(props, slots) => setContract({ props, slots })} /><CodePreview code={code} onCode={setCode} onPublish={() => void publish()} />{error ? <ThemedText accessibilityRole={error.includes('impossible') ? 'alert' : undefined}>{error}</ThemedText> : null}</ScreenShell>;
}
