import { useEffect } from 'react';
import { Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CmsCardTemplate, CmsView, RenderedPage } from '../types';
import { BreadcrumbScrollSpy, type BreadcrumbSection } from './breadcrumb-scrollspy';
import { RecursiveCard } from './recursive-card';
import { ViewRenderer } from './view-renderer';

/** Assemble les blocs L1 d'une page publique + fil d'Ariane ScrollSpy + SEO (titre). */
export function PageRenderer({ rendered }: { rendered: RenderedPage }) {
  const theme = useTheme();
  const { site, page, entity, views, viewsData, cardTemplates } = rendered;
  const templatesByUid = new Map<string, CmsCardTemplate>(cardTemplates.map((t) => [t.uid, t]));

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = String(rendered.seo?.title ?? page?.title ?? site.name);
    }
  }, [rendered.seo, page?.title, site.name]);

  const sections: BreadcrumbSection[] = (page?.blocks ?? []).map((block, index) => ({
    id: `section-${index}`,
    label: block.title ?? block.type,
  }));

  return (
    <ScrollView style={[styles.screen, { backgroundColor: theme.background }]} contentContainerStyle={styles.container}>
      <View style={styles.inner}>
        <BreadcrumbScrollSpy sections={[{ id: 'section-top', label: site.name }, ...sections]} />
        {page?.title ? (
          <View id="section-top" style={styles.hero}>
            <ThemedText type="title" style={styles.heroTitle}>
              {page.title}
            </ThemedText>
          </View>
        ) : null}
        {(page?.blocks ?? []).map((block, index) => (
          <View
            key={`${block.type}-${index}`}
            id={`section-${index}`}
            style={[styles.section, Platform.OS === 'web' ? ({ scrollMarginTop: 84 } as unknown as ViewStyle) : null]}>
            {block.title ? <ThemedText type="subtitle">{block.title}</ThemedText> : null}
            {block.type === 'richtext' ? <ThemedText style={styles.body}>{block.text ?? ''}</ThemedText> : null}
            {block.type === 'view' && block.viewUid && viewsData[block.viewUid] ? (
              <ViewRenderer
                view={views.find((v) => v.uid === block.viewUid) ?? ({ uid: block.viewUid, name: block.viewUid ?? '', entityUid: '', queryConfig: {}, exposedFilters: [], displayMode: 'grid', cardTemplateUid: cardTemplates[0]?.uid ?? '' } as CmsView)}
                page={viewsData[block.viewUid]}
                templatesByUid={templatesByUid}
                siteSlug={site.slug}
              />
            ) : null}
            {block.type === 'entity_detail' && entity ? (
              <RecursiveCard
                doc={entity}
                template={templatesByUid.get(cardTemplates[0]?.uid ?? '') ?? cardTemplates[0]}
                templatesByUid={templatesByUid}
                depth={1}
                siteSlug={site.slug}
              />
            ) : null}
          </View>
        ))}
        {entity && page?.pageKind === 'entity_detail' ? null : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.four },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  hero: { paddingTop: Spacing.two },
  heroTitle: { fontSize: 30, lineHeight: 38 },
  section: { gap: Spacing.two },
  body: { fontSize: 17, lineHeight: 25 },
});
