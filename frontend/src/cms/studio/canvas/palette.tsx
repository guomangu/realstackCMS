import { useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ThemedText } from '@/components/themed-text';
import { CANVAS_COMPONENTS, newNode } from './catalog';
import type { CanvasNode, CanvasPattern, ComponentContract } from '@/cms/types-canvas';
import { cloneCanvasNode, SECTION_PRESETS } from './tree-ops';
const COVERED = new Set(['ui.hero_banner', 'ui.grid_container', 'ui.stack_container', 'ui.horizontal_carousel', 'core.visual_query', 'ui.content_card']);
const COMMUNITY = [
  { type: 'ui.form_embed', label: 'Formulaire', category: 'Communauté', slots: [], props: { formUid: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.reaction_bar', label: 'Réactions', category: 'Communauté', slots: [], props: { title: { type: 'string' }, entityUid: { type: 'string' }, docId: { type: 'string' } } },
  { type: 'ui.wiki_toc', label: 'Sommaire Wiki', category: 'Communauté', slots: [], props: { title: { type: 'string' } } },
  { type: 'ui.comment_list', label: 'Commentaires', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, postSlug: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.wiki_history', label: 'Historique Wiki', category: 'Communauté', slots: [], props: { slug: { type: 'string' }, title: { type: 'string' }, entityUid: { type: 'string' } } },
  { type: 'ui.notification_bell', label: 'Notifications', category: 'Communauté', slots: [], props: { title: { type: 'string' }, handle: { type: 'string' } } },
  { type: 'ui.theme_switcher', label: 'Changer le thème', category: 'Communauté', slots: [], props: { title: { type: 'string' } } },
  { type: 'ui.wiki_backlinks', label: 'Pages liées Wiki', category: 'Communauté', slots: [], props: { slug: { type: 'string' }, entityUid: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.community_stats', label: 'Statistiques communauté', category: 'Communauté', slots: [], props: { title: { type: 'string' } } },
  { type: 'ui.contributors_grid', label: 'Contributeurs', category: 'Communauté', slots: [], props: { limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.tag_cloud', label: 'Nuage de tags', category: 'Communauté', slots: [], props: { limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.doc_neighbors', label: 'Page préc./suiv.', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, slug: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.activity_feed', label: 'Activité récente', category: 'Communauté', slots: [], props: { limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.trending_feed', label: 'Tendances', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.author_profile', label: 'Profil auteur', category: 'Communauté', slots: [], props: { handle: { type: 'string' }, title: { type: 'string' } } },
];
export function CanvasPalette({ add, saved = [], patterns = [], allowed = [] }: { add: (node: CanvasNode) => void; saved?: ComponentContract[]; patterns?: CanvasPattern[]; allowed?: string[] }) {
  const [category, setCategory] = useState('Tout');
  const normalized = saved.filter((item) => !COVERED.has(item.type)).map((item) => ({ ...item, props: item.props ?? Object.fromEntries(Object.entries(item.propsSchema ?? {}).map(([k, t]) => [k, { type: String(t) }])) }));
  const catalog = [...CANVAS_COMPONENTS, ...COMMUNITY, ...normalized];
  const visible = catalog.filter((item) => (!allowed.length || allowed.includes(item.type)) && (category === 'Tout' || item.category === category));
  return <View style={{ gap: 8 }}><ChoiceRow options={['Tout', ...new Set(catalog.map((item) => item.category))]} selected={category} onSelect={setCategory} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{SECTION_PRESETS.map((preset) => <StudioBtn key={preset.label} onPress={() => add(cloneCanvasNode(preset.node))}><ThemedText>+ {preset.label}</ThemedText></StudioBtn>)}{patterns.map((pattern) => <StudioBtn key={pattern.id} onPress={() => add({ id: `pattern-${Date.now()}`, type: 'Pattern', slots: { items: pattern.tree } })}><ThemedText>+ Pattern : {pattern.name}</ThemedText></StudioBtn>)}{visible.map((item) => <StudioBtn key={item.type} onPress={() => add(newNode(item.type))}><ThemedText>+ {item.label}</ThemedText></StudioBtn>)}</View>
  </View>;
}
