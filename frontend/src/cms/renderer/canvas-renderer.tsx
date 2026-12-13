import { useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ThemedText } from '@/components/themed-text';
import { renderCanvasWidget } from './canvas-widgets';
import { CommunityTimelineWidget } from './community-timeline-widget';
import type { CanvasNode } from '../types-canvas';
type Row = Record<string, unknown>;
function layoutStyle(props: Record<string, unknown>): ViewStyle {
  const clamped = (value: unknown) => Math.min(128, Math.max(0, Number(value) || 0));
  const align = ['flex-start', 'center', 'stretch'].includes(String(props.align)) ? props.align as ViewStyle['alignItems'] : undefined;
  return { ...(props.gap != null ? { gap: clamped(props.gap) } : {}), ...(props.padding != null ? { padding: clamped(props.padding) } : {}), ...(align ? { alignItems: align } : {}) };
}
const hasPhoto = (row: Row) => [row.imageUrl, row.mediaUrl, row.image].some(value => typeof value === 'string' && value.trim().length > 0);
export function CanvasRenderer({ nodes, data = [], siteSlug }: { nodes: CanvasNode[]; data?: Row[]; siteSlug?: string }) {
  const hasSiblingReactionBar = nodes.some((node) => node.type === 'ui.reaction_bar') && nodes.some((node) => ['ContentCard', 'ui.content_card'].includes(node.type));
  return <View style={{ gap: 12 }}>{nodes.map((node, i) => <CanvasBlock key={node.id ?? `${node.type}-${i}`} node={node} data={data} siteSlug={siteSlug} suppressAutomaticPostLike={hasSiblingReactionBar} />)}</View>;
}
function CanvasBlock({ node, data, siteSlug, suppressAutomaticPostLike = false, socialPhotoOnly = false }: { node: CanvasNode; data: Row[]; siteSlug?: string; suppressAutomaticPostLike?: boolean; socialPhotoOnly?: boolean }) {
  const [offset, setOffset] = useState(0), [filter, setFilter] = useState('Tous');
  const props = node.resolvedProps ?? node.props ?? {}, children = node.slots?.items ?? node.children ?? [];
  if (node.type === 'ui.community_timeline') {
    const query = children[0];
    if (!query) return null;
    const photoOnly = props.presentation === 'social-home';
    return <CommunityTimelineWidget siteSlug={siteSlug} entityUid={String(props.entityUid ?? 'post')}
      general={<CanvasBlock node={query} data={data} siteSlug={siteSlug} socialPhotoOnly={photoOnly} suppressAutomaticPostLike={suppressAutomaticPostLike} />}
      renderRows={(rows) => <CanvasRenderer nodes={node.slots?.itemTemplate ?? query.slots?.itemTemplate ?? []} data={rows} siteSlug={siteSlug} />} />;
  }
  if (node.type === 'VisualQueryList' || node.type === 'core.visual_query') {
    const resolved = node.slots?.items ?? [], sourceRows = data.length ? data : node.loopItems ?? [];
    const rows = socialPhotoOnly ? sourceRows.filter(hasPhoto) : sourceRows;
    const cards = socialPhotoOnly ? resolved.filter((item, index) => hasPhoto(sourceRows[index] ?? {}) || hasPhoto(item.resolvedProps ?? item.props ?? {})) : resolved;
    if (socialPhotoOnly && !rows.length && !cards.length) return <ThemedText accessibilityRole="status">Aucune publication photo pour le moment.</ThemedText>;
    const entityUid = typeof props.entityUid === 'string' ? props.entityUid : '';
    const rowsWithEntity: Row[] = rows.map((row): Row => ({ ...row, entityUid: row.entityUid ?? entityUid }));
    const filterField = Array.isArray(props.exposedFilters) && typeof props.exposedFilters[0] === 'string' ? props.exposedFilters[0] : 'category';
    const valueOf = (row: Row) => String(row[filterField] ?? '');
    if (cards.length) {
      const cats = [...new Set(rows.map(valueOf).filter(Boolean))];
      const visible = filter === 'Tous' ? cards : cards.filter((x, idx) => cards.length === rows.length ? (rows[idx] ? valueOf(rows[idx]) === filter : true) : rows.some(r => valueOf(r) === filter && (r.title === x.resolvedProps?.title || r.name === x.resolvedProps?.title)));
      const start = filter === 'Tous' ? Number(props.offset ?? 0) : 0, count = Number(props.columns ?? (visible.length || 3));
      const hasReactionBar = resolved.some((item) => item.type === 'ui.reaction_bar') && resolved.some((item) => ['ContentCard', 'ui.content_card'].includes(item.type));
      return <View style={{ gap: 8 }}>{cats.length ? <ChoiceRow options={['Tous', ...cats]} selected={filter} onSelect={setFilter} /> : null}<View testID={socialPhotoOnly ? 'social-photo-card-stack' : 'canvas-card-row'} style={{ flexDirection: socialPhotoOnly ? 'column' : 'row', width: '100%', gap: 8 }}>{visible.slice(start, start + count).map((item, i) => {
        const rowIndex = cards.indexOf(item);
        const cardTitle = String(item.resolvedProps?.title ?? item.props?.title ?? '');
        const cardHref = String(item.resolvedProps?.href ?? item.props?.href ?? item.resolvedProps?.slug ?? item.props?.slug ?? '');
        const explicitEntityUid = item.resolvedProps?.entityUid ?? (typeof item.props?.entityUid === 'string' ? item.props.entityUid : '');
        const explicitDocumentId = item.resolvedProps?.documentId ?? item.resolvedProps?.docId ?? (typeof item.props?.documentId === 'string' ? item.props.documentId : typeof item.props?.docId === 'string' ? item.props.docId : '');
        const matchedRow = rowsWithEntity.length === resolved.length
          ? rowsWithEntity[rowIndex]
          : rowsWithEntity.find((row) => (cardTitle && String(row.title ?? row.name ?? '') === cardTitle) || (cardHref && String(row.href ?? row.url ?? row.slug ?? '') === cardHref));
        const itemData = matchedRow ? [matchedRow] : rows;
        const hasReliableRow = Boolean(matchedRow) || rowsWithEntity.length === 0 || Boolean(explicitEntityUid && explicitDocumentId);
        return <CanvasBlock key={item.id ?? i} node={item} data={itemData} siteSlug={siteSlug} suppressAutomaticPostLike={suppressAutomaticPostLike || hasReactionBar || !hasReliableRow} />;
      })}</View></View>;
    }
    const visible = filter === 'Tous' ? rows : rows.filter(x => valueOf(x) === filter);
    return <View style={{ gap: 8 }}><ChoiceRow options={['Tous', ...new Set(rows.map(valueOf).filter(Boolean))]} selected={filter} onSelect={setFilter} />{visible.slice(0, Number(props.limit ?? 12)).map((item, i) => <CanvasRenderer key={String(item.id ?? i)} nodes={node.slots?.itemTemplate ?? []} data={[{ ...item, entityUid: item.entityUid ?? entityUid }]} siteSlug={siteSlug} />)}</View>;
  }
  if (node.type === 'HorizontalCarousel' || node.type === 'ui.horizontal_carousel') {
    const columns = Number(props.columns ?? 3);
    const hasReactionBar = children.some((child) => child.type === 'ui.reaction_bar') && children.some((child) => ['ContentCard', 'ui.content_card'].includes(child.type));
    return <View style={{ gap: 8, ...layoutStyle(props) }}><View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn accessibilityLabel="Précédent" onPress={() => setOffset(Math.max(0, offset - 1))}><ThemedText>‹</ThemedText></StudioBtn><StudioBtn accessibilityLabel="Suivant" onPress={() => setOffset(offset + 1)}><ThemedText>›</ThemedText></StudioBtn></View><View style={{ flexDirection: 'row', gap: Number(props.gap ?? 12) }}>{children.map((child, i) => <CanvasBlock key={child.id ?? i} node={child.type === 'VisualQueryList' || child.type === 'core.visual_query' ? { ...child, resolvedProps: { ...(child.resolvedProps ?? child.props ?? {}), offset, columns } } : child} data={data} siteSlug={siteSlug} suppressAutomaticPostLike={suppressAutomaticPostLike || hasReactionBar} />)}</View></View>;
  }
  const widget = renderCanvasWidget({ node, data, siteSlug, suppressAutomaticPostLike });
  if (widget) return widget;
  const direction = ['Grid', 'ui.grid_container'].includes(node.type) ? 'row' : 'column';
  const hasReactionBar = children.some((child) => child.type === 'ui.reaction_bar') && children.some((child) => ['ContentCard', 'ui.content_card'].includes(child.type));
  return <View style={{ flexDirection: direction, flexWrap: direction === 'row' ? 'wrap' : undefined, gap: 12, ...layoutStyle(props) }}>{children.map((x, i) => <CanvasBlock key={x.id ?? i} node={x} data={data} siteSlug={siteSlug} suppressAutomaticPostLike={suppressAutomaticPostLike || hasReactionBar} />)}{!children.length ? <ThemedText>{String(props.text ?? node.type)}</ThemedText> : null}</View>;
}
