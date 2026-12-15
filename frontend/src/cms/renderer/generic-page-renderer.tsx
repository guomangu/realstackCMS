import { SiteLink as Link } from '@/components/site-link';
import { Platform, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { CanvasNode, CmsCardTemplate, CmsView, GlobalRegionsMap, RenderedPage } from '../types';
import { BreadcrumbScrollSpy, type BreadcrumbSection } from './breadcrumb-scrollspy';
import { RecursiveCard } from './recursive-card';
import { ViewRenderer } from './view-renderer';
import { CanvasRenderer } from './canvas-renderer';
import { PageBreadcrumbs } from './page-breadcrumbs';
import type { SiteThemeConfig } from '../types-base';
import { SiteBackdrop } from './site-backdrop';
import { ThemeModeSwitcher, type ThemeMode, resolveEffectiveThemeColors } from './theme-mode-switcher';

const pickRegions = (regions: RenderedPage['globalRegions'], keys: ('header' | 'announcement' | 'sidebar' | 'footer')[]): CanvasNode[][] => !regions ? [] : Array.isArray(regions) ? regions.filter((r) => keys.some((k) => r.name.toLowerCase() === k)).map((r) => r.tree) : keys.flatMap((k) => (regions as GlobalRegionsMap)[k] ?? []);
export function GenericPageRenderer({ rendered, siteTheme, mode, onChange, colors }: { rendered: RenderedPage; siteTheme: Partial<SiteThemeConfig>; mode: ThemeMode; onChange: (mode: ThemeMode) => void; colors: ReturnType<typeof resolveEffectiveThemeColors> }) {
  const { site, page, entity, views, viewsData, cardTemplates } = rendered;
  const templates = new Map<string, CmsCardTemplate>(cardTemplates.map((item) => [item.uid, item]));
  const nodes = rendered.resolvedTree ?? rendered.canvasTree ?? (page as { tree?: CanvasNode[] } | null)?.tree ?? [];
  const data = [...(entity ? [{ ...entity.data, id: entity.id, entityUid: entity.entityUid, route_entity: { ...entity, ...entity.data, id: entity.id, entityUid: entity.entityUid } }] : []), ...Object.values(viewsData).flatMap((pageData) => pageData.items.map((item) => item.data))];
  const header = pickRegions(rendered.globalRegions, ['header', 'announcement']), footer = pickRegions(rendered.globalRegions, ['sidebar', 'footer']);
  const nav = (Array.isArray(site.navigation) ? site.navigation : []).filter((item): item is { label: string; path: string } => typeof item === 'object' && item !== null && 'label' in item && 'path' in item).map((item) => ({ label: String(item.label), path: String(item.path) }));
  const sections: BreadcrumbSection[] = (page?.blocks ?? []).map((block, index) => ({ id: `section-${index}`, label: block.title ?? block.type }));
  return <ScrollView style={[styles.screen, { backgroundColor: colors.background }]} contentContainerStyle={styles.container}>
    <SiteBackdrop theme={siteTheme}/><View style={styles.inner}>
      {header.map((nodes, index) => <CanvasRenderer key={`hdr-${index}`} nodes={nodes} siteSlug={site.slug}/>)}
      <BreadcrumbScrollSpy sections={[{ id: 'section-top', label: site.name }, ...sections]}/>
      {siteTheme.allowUserModeSwitch !== false ? <ThemeModeSwitcher mode={mode} onChange={onChange}/> : null}
      <PageBreadcrumbs breadcrumbs={rendered.breadcrumbs} siteSlug={site.slug}/>
      {nav.length ? <View style={[styles.nav, { borderColor: colors.border }]}>{nav.map((item) => <Link key={item.path} href={`/s/${site.slug}${item.path === '/' ? '' : item.path}` as never} asChild><Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.navItem, { backgroundColor: colors.surface }])}><ThemedText style={{ color: colors.accent, fontWeight: '600' }}>{item.label}</ThemedText></Pressable></Link>)}<Link href={`/s/${site.slug}/compte` as never} asChild><Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.navItem, { backgroundColor: colors.surface }])}><ThemedText style={{ color: colors.accent, fontWeight: '600' }}>Mon compte</ThemedText></Pressable></Link></View> : null}
      {page?.title ? <View id="section-top" style={styles.hero}><ThemedText type="title" style={[styles.heroTitle, { color: colors.text }]}>{page.title}</ThemedText></View> : null}
      {nodes.length ? <CanvasRenderer nodes={nodes} siteSlug={site.slug} data={data}/> : null}
      {page?.pageKind === 'entity_detail' && entity && !nodes.length && !(page.blocks ?? []).some((block) => block.type === 'entity_detail') ? <RecursiveCard doc={entity} template={templates.get(cardTemplates[0]?.uid ?? '') ?? cardTemplates[0]} templatesByUid={templates} depth={1} siteSlug={site.slug}/> : null}
      {(page?.blocks ?? []).map((block, index) => <View key={`${block.type}-${index}`} id={`section-${index}`} style={[styles.section, Platform.OS === 'web' ? ({ scrollMarginTop: 84 } as unknown as ViewStyle) : null]}>
        {block.title ? <ThemedText type="subtitle" style={{ color: colors.text }}>{block.title}</ThemedText> : null}{block.type === 'hero' && block.text ? <ThemedText style={[styles.body, { color: colors.text }]}>{block.text}</ThemedText> : null}
        {block.type === 'richtext' ? <ThemedText style={[styles.body, { color: colors.text }]}>{block.text ?? ''}</ThemedText> : null}
        {block.type === 'view' && block.viewUid && viewsData[block.viewUid] ? <ViewRenderer view={views.find((item) => item.uid === block.viewUid) ?? ({ uid: block.viewUid, name: block.viewUid, entityUid: '', queryConfig: {}, exposedFilters: [], displayMode: 'grid', cardTemplateUid: cardTemplates[0]?.uid ?? '' } as CmsView)} page={viewsData[block.viewUid]} templatesByUid={templates} siteSlug={site.slug}/> : null}
        {block.type === 'entity_detail' && entity ? <RecursiveCard doc={entity} template={templates.get(cardTemplates[0]?.uid ?? '') ?? cardTemplates[0]} templatesByUid={templates} depth={1} siteSlug={site.slug}/> : null}
      </View>)}
      {footer.map((nodes, index) => <CanvasRenderer key={`ftr-${index}`} nodes={nodes} siteSlug={site.slug}/>)}
    </View>
  </ScrollView>;
}
const styles = StyleSheet.create({ screen: { flex: 1 }, container: { alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.four }, inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four }, hero: { paddingTop: Spacing.two }, heroTitle: { fontSize: 30, lineHeight: 38 }, body: { fontSize: 17, lineHeight: 25 }, section: { gap: Spacing.two }, nav: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, paddingVertical: Spacing.two, borderBottomWidth: 1 }, navItem: { minHeight: 40, paddingHorizontal: Spacing.three, borderRadius: 9999, justifyContent: 'center' } });
