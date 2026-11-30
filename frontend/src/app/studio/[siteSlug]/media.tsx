import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { AsyncSection } from '@/components/async-section';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsMedia, type CmsMediaItem } from '@/cms/api/cms-media-client';
import { MediaCard } from '@/cms/studio/media-card';
import { ScreenShell } from '@/cms/studio/screen-shell';

/** Atelier Médias (DAM) — grille des médias, upload, mode point focal, suppression. */
export default function MediaScreen() {
  const theme = useTheme();
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>();
  const slug = String(siteSlug);
  const media = useCmsQuery(useCallback((s: AbortSignal) => cmsMedia.list(slug, s, 100), [slug]), `media:${slug}`);
  const [focalMode, setFocalMode] = useState(false);

  const pick = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) void cmsMedia.upload(slug, file, file.name).then(media.reload);
    };
    input.click();
  };

  return (
    <ScreenShell title={`Médias de /${slug}`}>
      <View style={styles.toolbar}>
        <Pressable accessibilityRole="button" onPress={pick} style={[styles.button, { backgroundColor: theme.accent }]}>
          <ThemedText style={styles.buttonText}>Uploader</ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setFocalMode((v) => !v)}
          style={[styles.button, styles.toggle, { borderColor: theme.glassBorder, backgroundColor: focalMode ? theme.backgroundSelected : 'transparent' }]}>
          <ThemedText style={{ color: theme.text }}>{focalMode ? '🎯 Mode focal : ON (tap sur une image)' : 'Mode focal : OFF'}</ThemedText>
        </Pressable>
      </View>
      <AsyncSection
        loading={media.loading}
        error={media.error}
        isEmpty={!media.data || media.data.items.length === 0}
        loadingLabel="Chargement des médias…"
        emptyTitle="Aucun média"
        emptyDescription="Uploadez une image ou un PDF."
        onRetry={media.reload}>
        <View style={styles.grid}>
          {(media.data?.items ?? []).map((item: CmsMediaItem) => (
            <MediaCard key={item.id} siteSlug={slug} item={item} focalMode={focalMode} onChanged={media.reload} />
          ))}
        </View>
      </AsyncSection>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', gap: Spacing.two },
  button: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center' },
  toggle: { borderWidth: 1 },
  buttonText: { color: '#f3f9ff', fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
});
