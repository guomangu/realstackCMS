import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cmsAdmin } from '../api/cms-admin-client';
import { RecursiveCard } from '../renderer/recursive-card';
import type { CardSlotBinding, CardSlotName, CmsCardTemplate, CmsEntityType } from '../types';
import { sampleDocFor } from './sample-doc-factory';

/** Aperçu live de la carte en construction + enregistrement + liste des cartes existantes. */
export function CardPreviewSection({ siteSlug, entity, slots, cards, onSaved }: {
  siteSlug: string;
  entity: CmsEntityType | undefined;
  slots: Partial<Record<CardSlotName, CardSlotBinding[]>>;
  cards: { items: unknown[] } | null;
  onSaved: () => void;
}) {
  const theme = useTheme();
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const template = useMemo<CmsCardTemplate | null>(() => {
    if (!entity) return null;
    return { id: 'preview', uid: 'preview', name: 'Aperçu', entityUid: entity.uid, defaultDepth: 2, layoutVariant: 'stack', slots };
  }, [entity, slots]);

  const save = async () => {
    if (!entity) return;
    try {
      await cmsAdmin.createCard(siteSlug, {
        uid: `${entity.uid}-card`,
        name: `Carte ${entity.displayName}`,
        entityUid: entity.uid,
        defaultDepth: 2,
        slots,
      });
      setSaveMsg('Carte enregistrée.');
      onSaved();
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Enregistrement impossible.');
    }
  };

  return (
    <View style={styles.gap}>
      {template && entity ? (
        <RecursiveCard doc={sampleDocFor(entity)} template={template} templatesByUid={new Map()} depth={2} siteSlug={siteSlug} />
      ) : null}
      <View style={styles.row}>
        <Pressable accessibilityRole="button" onPress={() => void save()} style={[styles.tagButton, { backgroundColor: theme.accent }]}>
          <ThemedText style={styles.tagText}>Enregistrer la carte</ThemedText>
        </Pressable>
      </View>
      {saveMsg ? <ThemedText style={{ color: theme.textSecondary }}>{saveMsg}</ThemedText> : null}
      <GlassSurface depth={2}>
        <ThemedText type="smallBold">Cartes existantes</ThemedText>
        {(cards?.items ?? []).map((card) => {
          const c = card as CmsCardTemplate;
          return (
            <ThemedText key={c.uid} style={{ color: theme.textSecondary }}>
              • {c.name} ({c.entityUid})
            </ThemedText>
          );
        })}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  row: { flexDirection: 'row', gap: Spacing.two },
  tagButton: { minHeight: 48, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center' },
  tagText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
