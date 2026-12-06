import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import type { CanvasNode } from '@/cms/types-canvas';
import { newNode } from './catalog';
import { cloneCanvasNode } from './tree-ops';
export function NodeTree({ nodes, onChange, onInspect, onSavePattern }: { nodes: CanvasNode[]; onChange: (nodes: CanvasNode[]) => void; onInspect: (node: CanvasNode) => void; onSavePattern: (node: CanvasNode) => void }) {
  const move = (index: number, step: number) => { const next = [...nodes]; const target = index + step; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; onChange(next); };
  const update = (index: number, node: CanvasNode) => onChange(nodes.map((item, i) => i === index ? node : item));
  return <View style={{ gap: 8 }}>{nodes.map((node, index) => <View key={node.id} style={{ padding: 8, borderWidth: 1, gap: 6 }}>
    <StudioBtn onPress={() => onInspect(node)}><ThemedText>{node.type}</ThemedText></StudioBtn><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      <StudioBtn accessibilityLabel="Monter" onPress={() => move(index, -1)}><ThemedText>↑</ThemedText></StudioBtn><StudioBtn accessibilityLabel="Descendre" onPress={() => move(index, 1)}><ThemedText>↓</ThemedText></StudioBtn>
      <StudioBtn onPress={() => onChange([...nodes.slice(0, index + 1), cloneCanvasNode(node), ...nodes.slice(index + 1)])}><ThemedText>Dupliquer</ThemedText></StudioBtn>
      <StudioBtn onPress={() => onSavePattern(node)}><ThemedText>Sauvegarder comme Pattern</ThemedText></StudioBtn><StudioBtn onPress={() => onChange(nodes.filter((_, i) => i !== index))} variant="danger"><ThemedText>Supprimer</ThemedText></StudioBtn>
    </View>{Object.entries(node.slots ?? { items: [] }).map(([slot, children]) => <View key={slot} style={{ marginLeft: 12 }}><ThemedText>Slot: {slot}</ThemedText><StudioBtn onPress={() => update(index, { ...node, slots: { ...node.slots, [slot]: [...children, newNode('ContentCard')] } })}><ThemedText>+ Ajouter dans {slot}</ThemedText></StudioBtn><NodeTree nodes={children} onChange={(value) => update(index, { ...node, slots: { ...node.slots, [slot]: value } })} onInspect={onInspect} onSavePattern={onSavePattern} /></View>)}
  </View>)}</View>;
}
