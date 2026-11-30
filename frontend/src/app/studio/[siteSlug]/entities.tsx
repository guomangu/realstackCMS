import { useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AsyncSection } from '@/components/async-section';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { EntityCardEditor } from '@/cms/studio/entity-card-editor';
import { EntityCreateBubble } from '@/cms/studio/entity-create-bubble';
import { FieldAddBubble } from '@/cms/studio/field-add-bubble';
import type { CmsEntityType } from '@/cms/types';

/** Atelier 1 — Entités, champs & liens (cartes L2 + bulles progressives). */
export default function EntitiesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>();
  const slug = String(siteSlug);
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const fetchEntities = useCallback((signal: AbortSignal) => cmsAdmin.listEntityTypes(slug, signal), [slug]);
  const { data, loading, error, reload } = useCmsQuery(fetchEntities, `admin:${slug}:entities`);

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.container,
        { paddingTop: Platform.OS === 'web' ? 24 : insets.top + Spacing.two, paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
      ]}>
      <View style={styles.inner}>
        <ThemedText type="subtitle" style={styles.heading}>
          Entités de /{slug}
        </ThemedText>
        <AsyncSection
          loading={loading}
          error={error}
          isEmpty={!data || data.items.length === 0}
          loadingLabel="Chargement des entités…"
          emptyTitle="Aucune entité"
          emptyDescription="Créez une première entité ci-dessous."
          onRetry={reload}>
          {(data?.items ?? []).map((entity: CmsEntityType) => (
            <View key={entity.uid}>
              <EntityCardEditor siteSlug={slug} entity={entity} onAddField={() => setAddingFor(entity.uid)} />
              {addingFor === entity.uid ? (
                <FieldAddBubble
                  siteSlug={slug}
                  entity={entity}
                  entities={data?.items ?? []}
                  onDone={reload}
                  onClose={() => setAddingFor(null)}
                />
              ) : null}
            </View>
          ))}
        </AsyncSection>
        <EntityCreateBubble siteSlug={slug} onCreated={reload} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignItems: 'center', paddingHorizontal: Spacing.three },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  heading: { fontSize: 24, lineHeight: 32 },
});
