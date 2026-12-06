import { useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ThemedText } from '@/components/themed-text';
import { renderCanvasWidget } from './canvas-widgets';
import type { CanvasNode } from '../types-canvas';
type Row = Record<string, unknown>;
function layoutStyle(props: Record<string, unknown>): ViewStyle {
  const clamped = (value: unknown) => Math.min(128, Math.max(0, Number(value) || 0));
  const align = ['flex-start', 'center', 'stretch'].includes(String(props.align)) ? props.align as ViewStyle['alignItems'] : undefined;
  return { ...(props.gap != null ? { gap: clamped(props.gap) } : {}), ...(props.padding != null ? { padding: clamped(props.padding) } : {}), ...(align ? { alignItems: align } : {}) };
}
export function CanvasRenderer({ nodes, data = [], siteSlug }: { nodes: CanvasNode[]; data?: Row[]; siteSlug?: string }) {
  return <View style={{ gap: 12 }}>{nodes.map((node, i) => <CanvasBlock key={node.id ?? `${node.type}-${i}`} node={node} data={data} siteSlug={siteSlug} />)}</View>;
}
function CanvasBlock({ node, data, siteSlug }: { node: CanvasNode; data: Row[]; siteSlug?: string }) {
  const [offset, setOffset] = useState(0), [filter, setFilter] = useState('Tous');
  const props = node.resolvedProps ?? node.props ?? {}, children = node.slots?.items ?? node.children ?? [];
  if (node.type === 'VisualQueryList' || node.type === 'core.visual_query') {
    const resolved = node.slots?.items ?? [], rows = data.length ? data : node.loopItems ?? [];
    const filterField = Array.isArray(props.exposedFilters) && typeof props.exposedFilters[0] === 'string' ? props.exposedFilters[0] : 'category';
    const valueOf = (row: Row) => String(row[filterField] ?? '');
    if (resolved.length) {
      const cats = [...new Set(rows.map(valueOf).filter(Boolean))];
      const visible = filter === 'Tous' ? resolved : resolved.filter((x, idx) => resolved.length === rows.length ? (rows[idx] ? valueOf(rows[idx]) === filter : true) : rows.some(r => valueOf(r) === filter && (r.title === x.resolvedProps?.title || r.name === x.resolvedProps?.title)));
      const start = filter === 'Tous' ? Number(props.offset ?? 0) : 0, count = Number(props.columns ?? (visible.length || 3));
      return <View style={{ gap: 8 }}>{cats.length ? <ChoiceRow options={['Tous', ...cats]} selected={filter} onSelect={setFilter} /> : null}<View style={{ flexDirection: 'row', gap: 8 }}>{visible.slice(start, start + count).map((item, i) => <CanvasBlock key={item.id ?? i} node={item} data={rows} siteSlug={siteSlug} />)}</View></View>;
    }
    const visible = filter === 'Tous' ? rows : rows.filter(x => valueOf(x) === filter);
    return <View style={{ gap: 8 }}><ChoiceRow options={['Tous', ...new Set(rows.map(valueOf).filter(Boolean))]} selected={filter} onSelect={setFilter} />{visible.slice(0, Number(props.limit ?? 12)).map((item, i) => <CanvasRenderer key={String(item.id ?? i)} nodes={node.slots?.itemTemplate ?? []} data={[item]} siteSlug={siteSlug} />)}</View>;
  }
  if (node.type === 'HorizontalCarousel' || node.type === 'ui.horizontal_carousel') {
    const columns = Number(props.columns ?? 3);
    return <View style={{ gap: 8, ...layoutStyle(props) }}><View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn accessibilityLabel="Précédent" onPress={() => setOffset(Math.max(0, offset - 1))}><ThemedText>‹</ThemedText></StudioBtn><StudioBtn accessibilityLabel="Suivant" onPress={() => setOffset(offset + 1)}><ThemedText>›</ThemedText></StudioBtn></View><View style={{ flexDirection: 'row', gap: Number(props.gap ?? 12) }}>{children.map((child, i) => <CanvasBlock key={child.id ?? i} node={child.type === 'VisualQueryList' || child.type === 'core.visual_query' ? { ...child, resolvedProps: { ...(child.resolvedProps ?? child.props ?? {}), offset, columns } } : child} data={data} siteSlug={siteSlug} />)}</View></View>;
  }
  const widget = renderCanvasWidget({ node, data, siteSlug });
  if (widget) return widget;
  const direction = ['Grid', 'ui.grid_container'].includes(node.type) ? 'row' : 'column';
  return <View style={{ flexDirection: direction, flexWrap: direction === 'row' ? 'wrap' : undefined, gap: 12, ...layoutStyle(props) }}>{children.map((x, i) => <CanvasBlock key={x.id ?? i} node={x} data={data} siteSlug={siteSlug} />)}{!children.length ? <ThemedText>{String(props.text ?? node.type)}</ThemedText> : null}</View>;
}
