import type { CanvasNode, ComponentContract } from '@/cms/types-canvas';
export const CANVAS_COMPONENTS: ComponentContract[] = [
  { type: 'HeroBanner', label: 'Bannière héro', category: 'Contenu', slots: ['actions'], props: { title: { type: 'string' }, subtitle: { type: 'string' }, color: { type: 'color' } } },
  { type: 'Grid', label: 'Grille', category: 'Mise en page', slots: ['items'], props: { columns: { type: 'number' }, gap: { type: 'number' } } },
  { type: 'Stack', label: 'Pile', category: 'Mise en page', slots: ['items'], props: { gap: { type: 'number' } } },
  { type: 'HorizontalCarousel', label: 'Carrousel horizontal', category: 'Contenu', slots: ['items'], props: { columns: { type: 'number' }, gap: { type: 'number' } } },
  { type: 'VisualQueryList', label: 'Liste dynamique', category: 'Données', slots: ['itemTemplate'], props: {} },
  { type: 'ContentCard', label: 'Carte de contenu', category: 'Contenu', slots: ['actions'], props: { title: { type: 'string' }, image: { type: 'media' } } },
];
export const newNode = (type: string): CanvasNode => ({ id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type, props: {}, slots: Object.fromEntries((CANVAS_COMPONENTS.find((item) => item.type === type)?.slots ?? []).map((slot) => [slot, []])) });
export const carouselPreset = (): CanvasNode[] => [{ ...newNode('HorizontalCarousel'), slots: { items: [{ ...newNode('VisualQueryList'), props: { entityUid: 'article', filterLogic: 'ET', limit: 6, viewMode: 'Carte' }, slots: { itemTemplate: [{ ...newNode('ContentCard'), props: { title: { source: 'data', path: 'loop_item.title' }, summary: { source: 'data', path: 'loop_item.excerpt' }, href: { source: 'data', path: 'loop_item.slug' } } }] } }] } }];
