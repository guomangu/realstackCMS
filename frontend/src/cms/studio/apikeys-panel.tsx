import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { ApiKey, createAdminApiKey, getAdminApiKeyUsage, listAdminApiKeys, revokeAdminApiKey, setAdminApiKeyQuota } from '@/cms/api/cms-apikeys-client';

export function ApiKeysPanel({ siteSlug }: { siteSlug: string }) {
  const theme = useTheme();
  const [items, setItems] = useState<ApiKey[]>([]); const [name, setName] = useState('');
  const [secret, setSecret] = useState(''); const [usage, setUsage] = useState<Record<string, number>>({});
  const [quotas, setQuotas] = useState<Record<string, string>>({});
  const [scopes, setScopes] = useState<string[]>([]);
  const options = ['content:read', 'content:write', 'media:read', 'media:write', 'commerce:read', 'commerce:write', 'webhooks:read', 'webhooks:write'];
  const load = () => { listAdminApiKeys(siteSlug).then(async (result) => { const keys=result.items??[];setItems(keys);const rows=await Promise.all(keys.map((key)=>getAdminApiKeyUsage(siteSlug,key.id)));setUsage(Object.fromEntries(rows.map((row)=>[row.id,row.usage[`api-key:${row.id}`]??0])));setQuotas(Object.fromEntries(rows.map((row)=>[row.id,row.quota===null?'':String(row.quota)]))); }).catch(() => {}); };
  useEffect(() => { load(); }, [siteSlug]);
  const bar = (label: string, value: number, limit: number) => <View key={label} style={{ gap: 4 }}>
    <ThemedText>{label}: {value} / {limit}</ThemedText><View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: limit, now: value }} style={{ height: 8, backgroundColor: theme.border, borderRadius: 4 }}>
      <View style={{ width: `${Math.min(100, limit ? value / limit * 100 : 0)}%`, height: 8, backgroundColor: theme.accent, borderRadius: 4 }} />
    </View>
  </View>;
  const requests = usage.requests ?? 0; const quota = usage.quota ?? usage.limit ?? usage.monthlyQuota ?? 1000;
  return <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}><ThemedText type="subtitle">Clés API</ThemedText>
    <TextInput value={name} onChangeText={setName} placeholder="Nom de la clé" /><ThemedText type="subtitle">Autorisations</ThemedText>
    {options.map((scope) => <Pressable key={scope} accessibilityRole="checkbox" accessibilityState={{ checked: scopes.includes(scope) }} onPress={() => setScopes((old) => old.includes(scope) ? old.filter((item) => item !== scope) : [...old, scope])}><ThemedText>{scopes.includes(scope) ? '☑' : '□'} {scope}</ThemedText></Pressable>)}
    <Pressable onPress={() => void createAdminApiKey(siteSlug, { name, scopes }).then((result) => { setSecret(result.secret); load(); })} style={{ padding: 8, backgroundColor: theme.surface }}><ThemedText>Créer une clé</ThemedText></Pressable>
    {secret ? <ThemedText>Copiez maintenant : {secret}</ThemedText> : null}
    {items.map((item) => <View key={item.id} style={{gap:6}}><ThemedText>{item.name} · {item.prefix} · {usage[item.id]??0} requêtes</ThemedText><TextInput accessibilityLabel={`Quota par minute ${item.name}`} keyboardType="number-pad" value={quotas[item.id]??''} onChangeText={(value)=>setQuotas((old)=>({...old,[item.id]:value}))} placeholder="Quota / minute" /><Pressable onPress={()=>void setAdminApiKeyQuota(siteSlug,item.id,quotas[item.id]?Number(quotas[item.id]):null).then(load)}><ThemedText>Enregistrer le quota</ThemedText></Pressable><Pressable onPress={() => void revokeAdminApiKey(siteSlug, item.id).then(load)}><ThemedText>Révoquer la clé</ThemedText></Pressable></View>)}
    <ThemedText type="subtitle">Quota & usage API</ThemedText>{bar('Requêtes', requests, quota)}{bar('Usage du quota', requests, quota)}
  </ScrollView>;
}
