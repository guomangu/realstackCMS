import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsDomains, type SiteDomain } from '@/cms/api/cms-domains-client';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ScreenShell } from '@/cms/studio/screen-shell';

/** Atelier Domaines — domaines personnalisés, vérification DNS 1 clic, primaire, statut TLS. */
export default function DomainsScreen() {
  const theme = useTheme();
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>();
  const slug = String(siteSlug);
  const domains = useCmsQuery(useCallback((s: AbortSignal) => cmsDomains.list(slug, s), [slug]), `domains:${slug}`);
  const [hostname, setHostname] = useState('');
  const [role, setRole] = useState<'primary' | 'alias'>('alias');
  const [msg, setMsg] = useState<string | null>(null);

  const create = async () => {
    try {
      await cmsDomains.create(slug, { hostname: hostname.trim().toLowerCase(), role });
      setMsg(`Domaine ${hostname.trim()} ajouté (vérifiez le DNS puis cliquez « Vérifier »).`);
      setHostname('');
      domains.reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Ajout impossible.');
    }
  };

  const item = (d: SiteDomain) => (
    <GlassSurface key={d.id} depth={2} style={styles.rowCard}>
      <ThemedText type="smallBold">{d.hostname} {d.role === 'primary' ? '★' : ''}</ThemedText>
      <ThemedText style={styles.msg}>DNS : {d.dnsStatus} {d.verifiedAt ? `• vérifié ${d.verifiedAt.slice(0, 10)}` : ''} • TLS Caddy on-demand</ThemedText>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" onPress={() => void cmsDomains.verify(slug, d.id).then(domains.reload)}><ThemedText style={styles.link}>Vérifier</ThemedText></Pressable>
        {d.role !== 'primary' ? (
          <Pressable accessibilityRole="button" onPress={() => void cmsDomains.setPrimary(slug, d.id).then(domains.reload)}><ThemedText style={styles.link}>Définir primaire</ThemedText></Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => void cmsDomains.remove(slug, d.id).then(domains.reload)}><ThemedText style={styles.danger}>Supprimer</ThemedText></Pressable>
      </View>
    </GlassSurface>
  );

  return (
    <ScreenShell title={`Domaines de /${slug}`}>
      <GlassSurface depth={2} style={styles.panel}>
        <ThemedText type="smallBold">Ajouter un domaine</ThemedText>
        <TextInput
          style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]}
          value={hostname}
          onChangeText={setHostname}
          placeholder="blog.monsite.fr"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
        />
        <ChoiceRow options={['alias', 'primary']} selected={role} onSelect={(v) => setRole(v as 'primary' | 'alias')} />
        <Pressable accessibilityRole="button" disabled={!hostname.trim()} onPress={() => void create()} style={[styles.button, { backgroundColor: theme.accent }]}>
          <ThemedText style={styles.buttonText}>Ajouter</ThemedText>
        </Pressable>
        {msg ? <ThemedText style={styles.msg}>{msg}</ThemedText> : null}
      </GlassSurface>
      <AsyncSection
        loading={domains.loading}
        error={domains.error}
        isEmpty={!domains.data || domains.data.items.length === 0}
        loadingLabel="Chargement des domaines…"
        emptyTitle="Aucun domaine"
        emptyDescription="Le domaine par défaut du site reste utilisé."
        onRetry={domains.reload}>
        {(domains.data?.items ?? []).map(item)}
      </AsyncSection>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  panel: { padding: Spacing.three, gap: Spacing.two },
  rowCard: { padding: Spacing.three, gap: Spacing.one },
  row: { flexDirection: 'row', gap: Spacing.three },
  input: { minHeight: 44, borderRadius: Radius.card, borderWidth: 1, paddingHorizontal: Spacing.three, fontSize: 15 },
  button: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center', alignSelf: 'flex-start' },
  buttonText: { color: '#f3f9ff', fontWeight: '600' },
  link: { color: '#2f7fd0', fontWeight: '600' },
  danger: { color: '#d33', fontWeight: '600' },
  msg: { fontSize: 13 },
});
