import type { CanvasNode } from '@/cms/types-canvas';
let cloneSequence = 0;
export function cloneCanvasNode(node: CanvasNode): CanvasNode {
  const clone = (item: CanvasNode): CanvasNode => ({
    ...item, id: `${item.id}-copy-${Date.now()}-${++cloneSequence}`,
    props: item.props ? { ...item.props } : undefined,
    slots: item.slots ? Object.fromEntries(Object.entries(item.slots).map(([key, nodes]) => [key, nodes.map(clone)])) : undefined,
    children: item.children?.map(clone),
  });
  return clone(node);
}
export const SECTION_PRESETS: { label: 'Section Hero + CTA' | 'Grille Articles'; node: CanvasNode }[] = [
  { label: 'Section Hero + CTA', node: { id: 'hero-cta', type: 'Stack', props: { gap: 16, padding: 24 }, children: [{ id: 'hero', type: 'HeroBanner', props: { title: 'Une belle histoire commence ici' } }, { id: 'cta', type: 'CtaButton', props: { label: 'Découvrir', href: '/articles' } }] } },
  { label: 'Grille Articles', node: { id: 'article-grid', type: 'Grid', props: { columns: 3, gap: 16 }, slots: { items: [{ id: 'article-query', type: 'VisualQueryList', props: { entityUid: 'article', limit: 6 }, slots: { itemTemplate: [{ id: 'article-card', type: 'ContentCard', props: { title: { source: 'data', path: 'loop_item.title' }, summary: { source: 'data', path: 'loop_item.excerpt' }, href: { source: 'data', path: 'loop_item.slug' } } }] } }] } } },
];
