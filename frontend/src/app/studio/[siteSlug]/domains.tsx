import { useCallback, useState } from 'react';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { Alert, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsDomains, type SiteDomain } from '@/cms/api/cms-domains-client';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ScreenShell } from '@/cms/studio/screen-shell';

const REDIRECT_STATUSES = ['301', '302', '307', '308', '410'] as const;
type RedirectItem = { id: string; sourcePath: string; targetPath: string; statusCode: number; isRegex: boolean };

/** Atelier Domaines — domaines personnalisés, vérification DNS 1 clic, primaire, statut TLS. */
export default function DomainsScreen() {
  const theme = useTheme();
  const slug = useStudioSiteSlug();
  const domains = useCmsQuery(useCallback((s: AbortSignal) => cmsDomains.list(slug, s), [slug]), `domains:${slug}`);
  const redirects = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listRedirects(slug, s), [slug]), `redirects:${slug}`);
  const [hostname, setHostname] = useState('');
  const [role, setRole] = useState<'primary' | 'alias'>('alias');
  const [msg, setMsg] = useState<string | null>(null);
  const [srcPath, setSrcPath] = useState('');
  const [dstPath, setDstPath] = useState('');
  const [status, setStatus] = useState<(typeof REDIRECT_STATUSES)[number]>('301');

  const confirm = (message: string, onYes: () => void) => {
    if (Platform.OS === 'web') {
      if (window.confirm(message)) onYes();
    } else {
      Alert.alert('Confirmation', message, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', style: 'destructive', onPress: onYes },
      ]);
    }
  };

  const createRedirect = async () => {
    try {
      await cmsAdmin.createRedirect(slug, { sourcePath: srcPath.trim(), targetPath: dstPath.trim(), statusCode: Number(status) });
      setMsg(`Redirection ${srcPath.trim()} → ${dstPath.trim()} ajoutée.`);
      setSrcPath('');
      setDstPath('');
      redirects.reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Ajout impossible.');
    }
  };

  const removeRedirect = (r: RedirectItem) =>
    confirm(`Supprimer la redirection ${r.sourcePath} ?`, () => {
      void cmsAdmin.deleteRedirect(slug, r.id).then(redirects.reload);
    });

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
      <GlassSurface depth={2} style={styles.panel}>
        <ThemedText type="smallBold">Ajouter une redirection</ThemedText>
        <TextInput
          style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]}
          value={srcPath}
          onChangeText={setSrcPath}
          placeholder="Ancienne adresse (ex. /blog)"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
        />
        <TextInput
          style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]}
          value={dstPath}
          onChangeText={setDstPath}
          placeholder="Nouvelle adresse (ex. /articles)"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
        />
        <ChoiceRow options={[...REDIRECT_STATUSES]} selected={status} onSelect={(v) => setStatus(v as (typeof REDIRECT_STATUSES)[number])} />
        <Pressable accessibilityRole="button" disabled={!srcPath.trim() || !dstPath.trim()} onPress={() => void createRedirect()} style={[styles.button, { backgroundColor: theme.accent, opacity: srcPath.trim() && dstPath.trim() ? 1 : 0.5 }]}>
          <ThemedText style={styles.buttonText}>Ajouter la redirection</ThemedText>
        </Pressable>
      </GlassSurface>
      <AsyncSection
        loading={redirects.loading}
        error={redirects.error}
        isEmpty={!redirects.data || redirects.data.items.length === 0}
        loadingLabel="Chargement des redirections…"
        emptyTitle="Aucune redirection"
        emptyDescription="Redirigez une ancienne adresse vers une nouvelle (301/302/307/308/410)."
        onRetry={redirects.reload}>
        {((redirects.data?.items ?? []) as RedirectItem[]).map((r) => (
          <GlassSurface key={r.id} depth={2} style={styles.rowCard}>
            <ThemedText type="smallBold">{r.sourcePath} → {r.targetPath}</ThemedText>
            <View style={styles.row}>
              <ChoiceRow
                options={[...REDIRECT_STATUSES]}
                selected={String(r.statusCode)}
                onSelect={(v) => void cmsAdmin.patchRedirect(slug, r.id, { statusCode: Number(v) }).then(redirects.reload)}
              />
              <Pressable accessibilityRole="button" onPress={() => removeRedirect(r)}>
                <ThemedText style={styles.danger}>Supprimer</ThemedText>
              </Pressable>
            </View>
          </GlassSurface>
        ))}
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
  buttonText: { color: '#ffffff', fontWeight: '600' },
  link: { color: '#4945ff', fontWeight: '600' },
  danger: { color: '#d02b20', fontWeight: '600' },
  msg: { fontSize: 13 },
});
