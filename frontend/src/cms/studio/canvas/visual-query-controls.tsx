import { View } from 'react-native';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import type { CanvasNode } from '@/cms/types-canvas';
export function VisualQueryControls({ node, entities, fields, onChange }: { node: CanvasNode; entities: string[]; fields: string[]; onChange: (node: CanvasNode) => void }) {
  const props = node.props ?? {}; const set = (key: string, value: unknown) => onChange({ ...node, props: { ...props, [key]: value } }); const contextual = Array.isArray(props.contextualFilters) ? props.contextualFilters as string[] : [];
  const toggle = (item: string) => set('contextualFilters', contextual.includes(item) ? contextual.filter((value) => value !== item) : [...contextual, item]);
  return <View style={{ gap: 8 }}><ThemedText type="smallBold">Liste de contenu — réglages visuels</ThemedText><ChoiceRow options={entities} selected={String(props.entityUid ?? '')} onSelect={(value) => set('entityUid', value)} /><ChoiceRow options={['ET', 'OU']} selected={String(props.filterLogic ?? 'ET')} onSelect={(value) => set('filterLogic', value)} /><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{['Exclure la fiche courante', 'Même taxonomie'].map((item) => <StudioBtn key={item} onPress={() => toggle(item)}><ThemedText>{contextual.includes(item) ? '✓ ' : ''}{item}</ThemedText></StudioBtn>)}</View><ChoiceRow options={fields} selected={String(props.sort ?? '')} onSelect={(value) => set('sort', value)} /><ChoiceRow options={['3', '6', '12']} selected={String(props.limit ?? '6')} onSelect={(value) => set('limit', Number(value))} /><ChoiceRow options={['Carte', 'Teaser', 'Mini-carte', 'Ligne', 'Slot libre']} selected={String(props.viewMode ?? 'Carte')} onSelect={(value) => set('viewMode', value)} /></View>;
}
