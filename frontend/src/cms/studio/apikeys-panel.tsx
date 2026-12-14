import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ApiKey, createAdminApiKey, getAdminApiKeyUsage, listAdminApiKeys, revokeAdminApiKey, setAdminApiKeyQuota } from '@/cms/api/cms-apikeys-client';
import { StudioBtn } from './studio-btn';

type Feedback = { message: string; error: boolean };
const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;
const options = ['content:read', 'content:write', 'media:read', 'media:write', 'commerce:read', 'commerce:write', 'webhooks:read', 'webhooks:write'];
const keyActionPending = (pending: Set<string>, id: string) => pending.has(`quota:${id}`) || pending.has(`revoke:${id}`);

export function ApiKeysPanel({ siteSlug }: { siteSlug: string }) {
  const [items, setItems] = useState<ApiKey[]>([]), [revokedItems, setRevokedItems] = useState<ApiKey[]>([]);
  const [name, setName] = useState(''), [scopes, setScopes] = useState<string[]>([]), [secret, setSecret] = useState<string | null>(null);
  const [usage, setUsage] = useState<Record<string, number | null>>({}), [quotas, setQuotas] = useState<Record<string, string>>({});
  const [usageMonth, setUsageMonth] = useState(new Date().toISOString().slice(0, 7));
  const [listLoading, setListLoading] = useState(true), [usageLoading, setUsageLoading] = useState(false);
  const [listError, setListError] = useState(''), [usageError, setUsageError] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null), [pending, setPending] = useState<Set<string>>(new Set());
  const pendingRef = useRef(new Set<string>()), requestRef = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestRef.current; setListLoading(true); setListError('');
    try {
      const keys = (await listAdminApiKeys(siteSlug)).items ?? [];
      if (request !== requestRef.current) return;
      const active = keys.filter(key => !key.revoked); setItems(active); setRevokedItems(keys.filter(key => key.revoked)); setListLoading(false);
      setUsageLoading(active.length > 0); setUsageError('');
      const results = await Promise.allSettled(active.map(key => getAdminApiKeyUsage(siteSlug, key.id)));
      if (request !== requestRef.current) return;
      const counts: Record<string, number | null> = {}, limits: Record<string, string> = {}; let failed = 0;
      results.forEach((result, index) => {
        const key = active[index];
        if (result.status === 'fulfilled') { counts[key.id] = result.value.usage[`api-key:${key.id}`] ?? 0; limits[key.id] = result.value.quota === null ? '' : String(result.value.quota); }
        else { counts[key.id] = null; failed += 1; }
      });
      const sample = results.find(result => result.status === 'fulfilled');
      setUsageMonth(sample?.status === 'fulfilled' ? sample.value.periodMonth ?? new Date().toISOString().slice(0, 7) : new Date().toISOString().slice(0, 7));
      setUsage(counts); setQuotas(limits);
      if (failed) setUsageError('Certaines données d’usage n’ont pas pu être chargées.');
    } catch (error) { if (request === requestRef.current) setListError(errorMessage(error, 'Impossible de charger les clés API.')); }
    finally { if (request === requestRef.current) { setListLoading(false); setUsageLoading(false); } }
  }, [siteSlug]);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void load(); });
    return () => { active = false; requestRef.current += 1; };
  }, [load]);

  const mutate = async <T,>(key: string, action: () => Promise<T>, success: string, afterSuccess?: (result: T) => void) => {
    if (pendingRef.current.has(key)) return;
    pendingRef.current.add(key); setPending(new Set(pendingRef.current)); setFeedback(null);
    try { const result = await action(); afterSuccess?.(result); setFeedback({ message: success, error: false }); await load(); }
    catch (error) { setFeedback({ message: errorMessage(error, 'Action impossible.'), error: true }); }
    finally { pendingRef.current.delete(key); setPending(new Set(pendingRef.current)); }
  };
  const create = () => {
    if (!name.trim()) { setFeedback({ message: 'Saisissez un nom pour la clé API.', error: true }); return; }
    setSecret(null);
    void mutate('create', () => createAdminApiKey(siteSlug, { name: name.trim(), scopes }), 'Clé API créée.', result => { setSecret(result.secret); setName(''); setItems(current => [result.key, ...current]); });
  };
  const saveQuota = (item: ApiKey) => {
    const raw = (quotas[item.id] ?? '').trim(), value = raw === '' ? null : Number(raw);
    if (value !== null && (!Number.isInteger(value) || value <= 0)) { setFeedback({ message: 'Le quota doit être un entier positif ou vide.', error: true }); return; }
    void mutate(`quota:${item.id}`, () => setAdminApiKeyQuota(siteSlug, item.id, value), `Quota mis à jour pour ${item.name}.`);
  };
  const revoke = (item: ApiKey) => void mutate(`revoke:${item.id}`, async () => {
    const result = await revokeAdminApiKey(siteSlug, item.id);
    if (!result.revoked) throw new Error('La clé API n’a pas pu être révoquée.');
    return result;
  }, 'Clé API révoquée.', () => { setItems(current => current.filter(key => key.id !== item.id)); setRevokedItems(current => [{ ...item, revoked: true }, ...current.filter(key => key.id !== item.id)]); });

  return <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
    <ThemedText type="subtitle">Clés API</ThemedText>
    <TextInput accessibilityLabel="Nom de la clé API" value={name} onChangeText={setName} placeholder="Nom de la clé" />
    <ThemedText type="subtitle">Autorisations</ThemedText>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{options.map(scope => <StudioBtn key={scope} accessibilityRole="checkbox" accessibilityState={{ checked: scopes.includes(scope) }} variant={scopes.includes(scope) ? 'primary' : 'secondary'} onPress={() => setScopes(old => old.includes(scope) ? old.filter(item => item !== scope) : [...old, scope])}><ThemedText>{scopes.includes(scope) ? '✓ ' : ''}{scope}</ThemedText></StudioBtn>)}</View>
    <StudioBtn disabled={pending.has('create') || !name.trim()} onPress={create}><ThemedText>{pending.has('create') ? 'Création…' : 'Créer une clé'}</ThemedText></StudioBtn>
    {feedback ? <ThemedText accessibilityRole={feedback.error ? 'alert' : undefined} accessibilityLiveRegion={feedback.error ? 'assertive' : 'polite'}>{feedback.message}</ThemedText> : null}
    {secret ? <View accessibilityLiveRegion="polite"><ThemedText>Secret disponible une seule fois : {secret}</ThemedText><StudioBtn onPress={() => setSecret(null)}><ThemedText>Masquer le secret</ThemedText></StudioBtn></View> : null}
    {listLoading ? <ThemedText accessibilityLiveRegion="polite">Chargement des clés API…</ThemedText> : null}
    {listError ? <View accessibilityLiveRegion="assertive"><ThemedText accessibilityRole="alert">{listError}</ThemedText><StudioBtn onPress={() => void load()}><ThemedText>Réessayer</ThemedText></StudioBtn></View> : null}
    {usageLoading ? <ThemedText accessibilityLiveRegion="polite">Chargement de l’usage…</ThemedText> : null}
    {usageError ? <ThemedText accessibilityRole="alert" accessibilityLiveRegion="assertive">{usageError}</ThemedText> : null}
    {!listLoading && !listError && items.length === 0 && revokedItems.length === 0 ? <ThemedText>Aucune clé API.</ThemedText> : null}
    {!listLoading && !listError && items.length === 0 && revokedItems.length > 0 ? <ThemedText>Aucune clé active.</ThemedText> : null}
    {items.length ? <ThemedText type="subtitle">Clés actives</ThemedText> : null}
    {items.map(item => <View key={item.id} style={{ gap: 6 }}>
      <ThemedText>{item.name} · {item.prefix}</ThemedText>
      <ThemedText>Utilisation mensuelle ({usageMonth}) : {usage[item.id] === null ? 'Indisponible' : usage[item.id] ?? 0} requêtes</ThemedText>
      <ThemedText>Quota par minute : {quotas[item.id] ? `${quotas[item.id]} requêtes/min` : 'Sans limite'}</ThemedText>
      <TextInput accessibilityLabel={`Quota par minute ${item.name}`} keyboardType="number-pad" value={quotas[item.id] ?? ''} onChangeText={value => setQuotas(old => ({ ...old, [item.id]: value }))} placeholder="Quota par minute" />
      <StudioBtn disabled={keyActionPending(pending, item.id)} onPress={() => saveQuota(item)}><ThemedText>{pending.has(`quota:${item.id}`) ? 'Enregistrement…' : 'Enregistrer le quota'}</ThemedText></StudioBtn>
      <StudioBtn variant="danger" disabled={keyActionPending(pending, item.id)} onPress={() => revoke(item)}><ThemedText>{pending.has(`revoke:${item.id}`) ? 'Révocation…' : 'Révoquer la clé'}</ThemedText></StudioBtn>
    </View>)}
    {revokedItems.length ? <><ThemedText type="subtitle">Clés révoquées</ThemedText>{revokedItems.map(item => <ThemedText key={item.id}>{item.name} · {item.prefix} · Révoquée</ThemedText>)}</> : null}
  </ScrollView>;
}
