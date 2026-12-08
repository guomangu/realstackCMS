import { useCallback, useState } from 'react';
import { View, TextInput, Switch } from 'react-native';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsApiMapper, type MapperConfig } from '@/cms/api/cms-api-mapper-client';

export default function ApiMapper() {
  const slug = useStudioSiteSlug();
  const query = useCmsQuery(useCallback((signal: AbortSignal) => cmsApiMapper.get(slug, signal), [slug]), `mapper:${slug}`);
  const [config, setConfig] = useState<MapperConfig>({ source: '', entityUid: '', fields: {}, autoCreate: false, nonDestructiveUpsert: true });
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mappingId, setMappingId] = useState('');
  const [samplePayload, setSamplePayload] = useState('{"id":"demo"}');
  const update = (patch: Partial<MapperConfig>) => setConfig(value => ({ ...value, ...patch }));
  const parseSample = () => {
    try { return { value: JSON.parse(samplePayload) as unknown }; }
    catch { setError('JSON d’exemple invalide.'); return null; }
  };
  const run = async <T,>(task: () => Promise<T>, done: (value: T) => void) => {
    if (busy) return;
    setBusy(true); setError('');
    try { done(await task()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'L’opération a échoué.'); }
    finally { setBusy(false); }
  };
  const inspect = () => {
    const sample = parseSample();
    if (sample) void run(() => cmsApiMapper.inspect(slug, sample.value), value => setResult(JSON.stringify(value, null, 2)));
  };
  const preview = () => {
    const sample = parseSample();
    if (sample) void run(() => cmsApiMapper.preview(slug, mappingId, sample.value), value => setResult(JSON.stringify(value, null, 2)));
  };
  const sync = () => {
    const sample = parseSample();
    if (!sample) return;
    const items = Array.isArray(sample.value) ? sample.value : [sample.value];
    if (!items.every(item => typeof item === 'object' && item !== null && !Array.isArray(item))) {
      setError('Le JSON d’exemple doit contenir un objet ou un tableau d’objets.'); return;
    }
    void run(() => cmsApiMapper.sync(slug, mappingId, items as Record<string, unknown>[]), value => setResult(JSON.stringify(value, null, 2)));
  };
  return <ScreenShell title="Correspondance API">
    <ThemedText>JSON source tree</ThemedText>
    <TextInput accessibilityLabel="Source identifier" value={config.source} onChangeText={source => update({ source })} placeholder="Source name or endpoint" />
    <ThemedText>{JSON.stringify(query.data?.items ?? [], null, 2)}</ThemedText>
    {query.error ? <ThemedText accessibilityRole="alert">{query.error}</ThemedText> : null}
    <TextInput accessibilityLabel="Entity" value={config.entityUid} onChangeText={entityUid => update({ entityUid })} placeholder="Entity UID" />
    <TextInput accessibilityLabel="JSON d’exemple" value={samplePayload} onChangeText={setSamplePayload} placeholder='{"id":"demo"}' multiline />
    <TextInput accessibilityLabel="Field mapping" onChangeText={value => {
      try { update({ fields: JSON.parse(value) as Record<string, string> }); setError(''); }
      catch { setError('Le mapping doit être un objet JSON valide.'); }
    }} placeholder='{"targetField":"source.path"}' />
    <View><ThemedText>Auto-create missing</ThemedText><Switch value={config.autoCreate} onValueChange={autoCreate => update({ autoCreate })} /></View>
    <View><ThemedText>Non-destructive upsert</ThemedText><Switch value={config.nonDestructiveUpsert} onValueChange={nonDestructiveUpsert => update({ nonDestructiveUpsert })} /></View>
    <StudioBtn disabled={busy} onPress={() => void run(() => cmsApiMapper.save(slug, config), saved => { setMappingId(saved.id); setResult(JSON.stringify(saved)); })}><ThemedText>Save mapping</ThemedText></StudioBtn>
    <StudioBtn disabled={busy} onPress={inspect}><ThemedText>Inspect JSON</ThemedText></StudioBtn>
    <StudioBtn disabled={busy || !mappingId} onPress={preview}><ThemedText>Dry run preview</ThemedText></StudioBtn>
    <StudioBtn disabled={busy || !mappingId} onPress={sync}><ThemedText>Sync</ThemedText></StudioBtn>
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
    <ThemedText>{result}</ThemedText>
  </ScreenShell>;
}
