import { useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ThemedText } from '@/components/themed-text';
import type { CanvasNode } from '../types-canvas';
export function CanvasRenderer({ nodes, data = [] }: { nodes: CanvasNode[]; data?: Record<string, unknown>[] }) {
  return <View style={{ gap: 12 }}>{nodes.map((node, i) => <CanvasBlock key={node.id ?? `${node.type}-${i}`} node={node} data={data} />)}</View>;
}
function CanvasBlock({ node, data }: { node: CanvasNode; data: Record<string, unknown>[] }) {
  const [offset, setOffset] = useState(0); const [filter, setFilter] = useState('Tous');
  const props = node.resolvedProps ?? node.props ?? {}, children = node.slots?.items ?? node.children ?? [], title = String(read(props, 'title', data) ?? node.type);
  if (node.type === 'VisualQueryList' || node.type === 'core.visual_query') {
    const resolvedItems = node.slots?.items ?? []; const rows = data.length ? data : (node.loopItems ?? []);
    if (resolvedItems.length && !node.slots?.itemTemplate?.length) return <CanvasRenderer nodes={resolvedItems} data={rows} />;
    const visible = filter === 'Tous' ? rows : rows.filter((item) => String(item.category ?? '') === filter);
    return <View style={{ gap: 8 }}><ChoiceRow options={['Tous', ...new Set(rows.map((item) => String(item.category ?? '')).filter(Boolean))]} selected={filter} onSelect={setFilter} />{visible.slice(0, Number(read(props, 'limit', rows) ?? 12)).map((item, index) => <CanvasRenderer key={String(item.id ?? index)} nodes={node.slots?.itemTemplate ?? []} data={[item]} />)}</View>;
  }
  if (node.type === 'HorizontalCarousel' || node.type === 'ui.horizontal_carousel') return <View style={{ gap: 8 }}><View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn accessibilityLabel="Précédent" onPress={() => setOffset(Math.max(0, offset - 1))}><ThemedText>‹</ThemedText></StudioBtn><StudioBtn accessibilityLabel="Suivant" onPress={() => setOffset(offset + 1)}><ThemedText>›</ThemedText></StudioBtn></View><View style={{ flexDirection: 'row', gap: Number(read(props, 'gap', data) ?? 12) }}>{(children.length === 1 && (children[0].type === 'VisualQueryList' || children[0].type === 'core.visual_query') ? children : children.slice(offset, offset + Number(read(props, 'columns', data) ?? 3))).map((child, idx) => <CanvasBlock key={child.id ?? `c-${idx}`} node={child} data={child.type === 'VisualQueryList' || child.type === 'core.visual_query' ? data.slice(offset, offset + Number(read(props, 'columns', data) ?? 3)) : data} />)}</View></View>;
  if (node.type === 'ContentCard' || node.type === 'ui.content_card') return <View style={{ padding: 12, borderWidth: 1, gap: 6 }}><ThemedText type="smallBold">{String(data[0]?.title ?? title)}</ThemedText><ThemedText>{String(data[0]?.slug ?? read(props, 'href', data) ?? '')}</ThemedText></View>;
  if (node.type === 'HeroBanner' || node.type === 'ui.hero_banner') return <View style={{ padding: 20, backgroundColor: String(read(props, 'color', data) ?? '#302b63') }}><ThemedText type="title" style={{ color: 'white' }}>{title}</ThemedText>{children.map((child, idx) => <CanvasBlock key={child.id ?? `h-${idx}`} node={child} data={data} />)}</View>;
  return <View style={{ flexDirection: node.type === 'Grid' || node.type === 'ui.grid_container' ? 'row' : 'column', flexWrap: node.type === 'Grid' || node.type === 'ui.grid_container' ? 'wrap' : undefined, gap: 12 }}>{children.map((child, idx) => <CanvasBlock key={child.id ?? `g-${idx}`} node={child} data={data} />)}{!children.length && !['Grid', 'Stack', 'ui.grid_container', 'ui.stack_container'].includes(node.type) ? <ThemedText>{String(read(props, 'text', data) ?? title)}</ThemedText> : null}</View>;
}
function read(props: Record<string, unknown>, key: string, data: Record<string, unknown>[]): unknown { const value = props[key]; if (!value || typeof value !== 'object' || !('source' in value)) return value; const binding = value as { source: string; value?: unknown; path?: string }; if (binding.source !== 'data') return binding.value; return (binding.path ?? '').replace(/^loop_item\./, '').split('.').reduce<unknown>((current, part) => (current as Record<string, unknown> | undefined)?.[part], data[0]); }
