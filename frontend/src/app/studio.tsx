import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useStudioSites } from '@/cms/studio/use-studio-sites';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { SiteCreateBubble } from '@/cms/studio/site-create-bubble';
import { StartGuide } from '@/cms/studio/start-guide';
import { TemplatePicker } from '@/cms/studio/template-picker';
import type { CmsSite } from '@/cms/types';

/** Hub Studio : cartes des sites + cr\u00e9ation progressive via bulle 2 champs. */
export default function StudioScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [creating, setCreating] = useState(false);
  const { data, loading, error: loadError, errorCode, reload } = useStudioSites();

  const removeSite = (site: CmsSite) => {
    const doDelete = async () => {
      try {
        await cmsAdmin.deleteSite(site.slug);
        reload();
      } catch {
        Alert.alert('Suppression impossible', 'Vérifiez que le site ne contient plus de contenus bloquants.');
      }
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`Supprimer définitivement le site « ${site.name} » (/${site.slug}) ?`)) void doDelete();
    } else {
      Alert.alert('Supprimer le site', `Supprimer « ${site.name} » (/${site.slug}) ?`, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => void doDelete() },
      ]);
    }
  };

  useEffect(() => {
    if (errorCode === 'SESSION_EXPIRED') router.replace('/login');
  }, [errorCode, router]);

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: Platform.OS === 'web' ? 88 : insets.top + Spacing.three,
          paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
        },
      ]}>
      <View style={styles.inner}>
        <View style={styles.headerRow}>
          <ThemedText type="subtitle" style={styles.heading}>
            Studio
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCreating((v) => !v)}
            style={[styles.tagButton, { backgroundColor: theme.accent }]}>
            <ThemedText style={styles.tagText}>+ Nouveau site</ThemedText>
          </Pressable>
        </View>
        {creating ? <SiteCreateBubble onCreated={reload} onClose={() => setCreating(false)} /> : <TemplatePicker onCreated={reload} />}
        {data && data.items.length > 0 ? <StartGuide slug={data.items[0].slug} /> : null}
        <AsyncSection
          loading={loading}
          error={loadError}
          isEmpty={!data || data.items.length === 0}
          loadingLabel="Chargement des sites\u2026"
          emptyTitle="Aucun site"
          emptyDescription="Cr\u00e9ez votre premier site avec le bouton + Nouveau site."
          onRetry={reload}>
          {(data?.items ?? []).map((site: CmsSite) => (
            <Pressable key={site.id} onPress={() => router.push(`/studio/${site.slug}`)} accessibilityRole="button">
              <GlassSurface>
                <ThemedText type="smallBold">{site.name}</ThemedText>
                <ThemedText style={{ color: theme.textSecondary }}>
                  /{site.slug} — {site.status}
                </ThemedText>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => router.push(`/s/${site.slug}`)}
                    style={[styles.miniTag, { backgroundColor: theme.backgroundElement }]}>
                    <ThemedText>Voir le site public</ThemedText>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => removeSite(site)} style={[styles.miniTag, { backgroundColor: theme.dangerSoft }]}>
                    <ThemedText style={{ color: theme.danger, fontWeight: '600' }}>Supprimer</ThemedText>
                  </Pressable>
                </View>
              </GlassSurface>
            </Pressable>
          ))}
        </AsyncSection>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignItems: 'center', paddingHorizontal: Spacing.three },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  heading: { fontSize: 26, lineHeight: 34 },
  tagButton: {
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', gap: Spacing.two },
  miniTag: { minHeight: 48, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center' },
});
