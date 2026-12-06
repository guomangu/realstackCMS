import { useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ThemedText } from '@/components/themed-text';
import type { CanvasNode } from '../types-canvas';
type Row = Record<string, unknown>;
export function CanvasRenderer({ nodes, data = [] }: { nodes: CanvasNode[]; data?: Row[] }) {
  return <View style={{ gap: 12 }}>{nodes.map((node, i) => <CanvasBlock key={node.id ?? `${node.type}-${i}`} node={node} data={data} />)}</View>;
}
function CanvasBlock({ node, data }: { node: CanvasNode; data: Row[] }) {
  const [offset, setOffset] = useState(0); const [filter, setFilter] = useState('Tous');
  const props = node.resolvedProps ?? node.props ?? {}, children = node.slots?.items ?? node.children ?? [];
  const title = String(read(props, 'title', data) ?? node.type);
  if (node.type === 'VisualQueryList' || node.type === 'core.visual_query') {
    const resolved = node.slots?.items ?? [], rows = data.length ? data : node.loopItems ?? [];
    if (resolved.length) {
      const cats = [...new Set(rows.map(x => String(x.category ?? '')).filter(Boolean))];
      const visible = filter === 'Tous' ? resolved : resolved.filter((x, idx) => resolved.length === rows.length ? (rows[idx] ? String(rows[idx].category ?? '') === filter : true) : rows.some(r => String(r.category ?? '') === filter && (r.title === x.resolvedProps?.title || r.name === x.resolvedProps?.title)));
      const start = filter === 'Tous' ? Number(props.offset ?? 0) : 0, count = Number(props.columns ?? (visible.length || 3));
      return <View style={{ gap: 8 }}>{cats.length ? <ChoiceRow options={['Tous', ...cats]} selected={filter} onSelect={value => { setFilter(value); setOffset(0); }} /> : null}<View style={{ flexDirection: 'row', gap: 8 }}>{visible.slice(start, start + count).map((item, i) => <CanvasBlock key={item.id ?? i} node={item} data={rows} />)}</View></View>;
    }
    const visible = filter === 'Tous' ? rows : rows.filter(x => String(x.category ?? '') === filter);
    return <View style={{ gap: 8 }}><ChoiceRow options={['Tous', ...new Set(rows.map(x => String(x.category ?? '')).filter(Boolean))]} selected={filter} onSelect={value => { setFilter(value); setOffset(0); }} />{visible.slice(0, Number(read(props, 'limit', rows) ?? 12)).map((item, i) => <CanvasRenderer key={String(item.id ?? i)} nodes={node.slots?.itemTemplate ?? []} data={[item]} />)}</View>;
  }
  if (node.type === 'HorizontalCarousel' || node.type === 'ui.horizontal_carousel') {
    const columns = Number(read(props, 'columns', data) ?? 3);
    return <View style={{ gap: 8 }}><View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn accessibilityLabel="Précédent" onPress={() => setOffset(Math.max(0, offset - 1))}><ThemedText>‹</ThemedText></StudioBtn><StudioBtn accessibilityLabel="Suivant" onPress={() => setOffset(offset + 1)}><ThemedText>›</ThemedText></StudioBtn></View><View style={{ flexDirection: 'row', gap: Number(read(props, 'gap', data) ?? 12) }}>{children.map((child, i) => <CanvasBlock key={child.id ?? i} node={child.type === 'VisualQueryList' || child.type === 'core.visual_query' ? { ...child, resolvedProps: { ...(child.resolvedProps ?? child.props ?? {}), offset, columns } } : child} data={data} />)}</View></View>;
  }
  if (node.type === 'ContentCard' || node.type === 'ui.content_card') {
    const bound = read(props, 'title', data), heading = bound != null && String(bound) !== node.type ? bound : data[0]?.title ?? data[0]?.name ?? node.type;
    const summary = read(props, 'summary', data), href = read(props, 'href', data) ?? data[0]?.slug ?? read(props, 'slug', data);
    return <View style={{ padding: 12, borderWidth: 1, gap: 6 }}><ThemedText type="smallBold">{String(heading)}</ThemedText>{summary ? <ThemedText>{String(summary)}</ThemedText> : null}{href ? <ThemedText>{String(href)}</ThemedText> : null}</View>;
  }
  if (node.type === 'HeroBanner' || node.type === 'ui.hero_banner') return <View style={{ padding: 20, backgroundColor: String(read(props, 'color', data) ?? '#302b63') }}><ThemedText type="title" style={{ color: 'white' }}>{title}</ThemedText>{children.map((x, i) => <CanvasBlock key={x.id ?? i} node={x} data={data} />)}</View>;
  return <View style={{ flexDirection: ['Grid', 'ui.grid_container'].includes(node.type) ? 'row' : 'column', flexWrap: ['Grid', 'ui.grid_container'].includes(node.type) ? 'wrap' : undefined, gap: 12 }}>{children.map((x, i) => <CanvasBlock key={x.id ?? i} node={x} data={data} />)}{!children.length ? <ThemedText>{String(read(props, 'text', data) ?? title)}</ThemedText> : null}</View>;
}
function read(props: Record<string, unknown>, key: string, data: Row[]): unknown {
  const v = props[key]; if (!v || typeof v !== 'object') return v;
  const b = v as { source?: string; type?: string; value?: unknown; path?: string; field?: string };
  const source = b.source ?? b.type; if (source === 'static' || source === 'fixed') return b.value;
  if (!['data', 'loop_item', 'route_entity', 'route_param'].includes(source ?? '')) return v;
  const path = (b.path ?? b.field ?? '').replace(/^(loop_item\.|fields\.)/, '');
  return path ? path.split('.').reduce<unknown>((a, k) => (a as Row | undefined)?.[k], data[0]) : data[0] ?? b.value;
}
