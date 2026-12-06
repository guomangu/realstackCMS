import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { FormField } from '@/cms/studio/form-field';
import { ThemedText } from '@/components/themed-text';
import { VisualQueryControls } from './visual-query-controls';
import type { CanvasNode, ComponentContract, PropBinding } from '@/cms/types-canvas';
export function PropsInspector({ node, contract, onChange, fields = [], loop = false, onMedia, entities = [] }: { node: CanvasNode; contract?: ComponentContract; onChange: (node: CanvasNode) => void; fields?: string[]; loop?: boolean; onMedia?: () => void; entities?: string[] }) {
  const props = { ...(node.props ?? {}) } as Record<string, PropBinding | unknown>;
  const set = (key: string, value: unknown) => onChange({ ...node, props: { ...props, [key]: value } });
  return <View style={{ gap: 8 }}><ThemedText type="smallBold">Propriétés visuelles</ThemedText>{['VisualQueryList', 'core.visual_query'].includes(node.type) ? <VisualQueryControls node={node} entities={entities} fields={fields} onChange={onChange} /> : null}{Object.entries(contract?.props ?? {}).map(([name, schema]) => {
    const raw = props[name] as PropBinding; const binding = raw && typeof raw === 'object' && 'source' in raw ? raw : { source: 'fixed', value: raw } as PropBinding;
    return <View key={name}><ThemedText>{name}</ThemedText><ChoiceRow options={['Valeur fixe', 'Lier à une donnée']} selected={binding.source === 'data' ? 'Lier à une donnée' : 'Valeur fixe'} onSelect={(value) => set(name, value === 'Lier à une donnée' ? { source: 'data', value: '', path: '' } : { source: 'fixed', value: binding.value })} />
      {binding.source === 'data' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{(loop ? ['loop_item.title', 'loop_item.slug', 'loop_item.coverImage.url', 'loop_item.meta.url'] : fields).map((path) => <StudioBtn key={path} onPress={() => set(name, { ...binding, path })}><ThemedText>{path}</ThemedText></StudioBtn>)}</View> : schema.type === 'boolean' || schema.type === 'enum' ? <ChoiceRow options={schema.type === 'boolean' ? ['Oui', 'Non'] : schema.options ?? []} selected={String(binding.value ?? '')} onSelect={(value) => set(name, value)} /> : schema.type === 'number' ? <View style={{ flexDirection: 'row' }}><StudioBtn onPress={() => set(name, Number(binding.value ?? 0) - 1)}><ThemedText>−</ThemedText></StudioBtn><StudioBtn onPress={() => set(name, Number(binding.value ?? 0) + 1)}><ThemedText>+</ThemedText></StudioBtn></View> : schema.type === 'color' ? <ChoiceRow options={['#302b63', '#ef476f', '#118ab2', '#ffd166']} selected={String(binding.value ?? '')} onSelect={(value) => set(name, value)} /> : schema.type === 'media' ? <StudioBtn onPress={onMedia}><ThemedText>Choisir un média</ThemedText></StudioBtn> : <FormField label={name} value={String(binding.value ?? '')} onChangeText={(value) => set(name, { source: 'fixed', value })} />}</View>;
  })}</View>;
}
