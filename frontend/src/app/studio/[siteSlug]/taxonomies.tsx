import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsTaxonomies } from '@/cms/api/cms-taxonomies-client';
export default function TaxonomiesScreen() {
  const slug = useStudioSiteSlug(); const [name, setName] = useState(''); const [term, setTerm] = useState(''); const [parent, setParent] = useState(''); const [vocab, setVocab] = useState(''); const [error, setError] = useState('');
  const query = useCmsQuery(useCallback((s: AbortSignal) => cmsTaxonomies.vocabularies(slug, s), [slug]), `taxonomies:${slug}`); const selected = query.data?.items.find((item) => item.id === vocab) ?? query.data?.items[0];
  const vocabularyId = selected?.id; const terms = useCmsQuery(useCallback((s: AbortSignal) => vocabularyId ? cmsTaxonomies.terms(slug, vocabularyId, s) : Promise.resolve({ items: [] }), [slug, vocabularyId]), `terms:${slug}:${selected?.id}`);
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); setError(''); query.reload(); terms.reload(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action impossible.'); } };
  return <ScreenShell title="Taxonomies"><FormField label="Nom du vocabulaire" value={name} onChangeText={setName} /><StudioBtn variant="primary" onPress={() => void run(async () => { await cmsTaxonomies.createVocabulary(slug, { name, slug: name.toLowerCase().replace(/\s+/g, '-') }); setName(''); })}><ThemedText>Créer un vocabulaire</ThemedText></StudioBtn>
    <ChoiceRow options={(query.data?.items ?? []).map((item) => item.name)} selected={selected?.name ?? ''} onSelect={(value) => setVocab(query.data?.items.find((item) => item.name === value)?.id ?? '')} />
    {selected ? <><FormField label="Nouveau terme" value={term} onChangeText={setTerm} /><ChoiceRow options={['Racine', ...(terms.data?.items ?? []).map((item) => item.name)]} selected={(terms.data?.items ?? []).find((item) => item.id === parent)?.name ?? 'Racine'} onSelect={(value) => setParent(terms.data?.items.find((item) => item.name === value)?.id ?? '')} /><StudioBtn variant="primary" onPress={() => void run(async () => { await cmsTaxonomies.createTerm(slug, selected.id, { name: term, slug: term.toLowerCase().replace(/\s+/g, '-'), parentId: parent || null }); setTerm(''); })}><ThemedText>Ajouter le terme</ThemedText></StudioBtn></> : null}
    <View>{(terms.data?.items ?? []).map((item) => <View key={item.id} style={{ marginLeft: item.parentId ? 20 : 0 }}><StudioBtn onPress={() => setParent(item.id)}><ThemedText>{item.name}</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={() => void run(() => cmsTaxonomies.deleteTerm(slug, selected!.id, item.id))}><ThemedText>Supprimer</ThemedText></StudioBtn></View>)}</View>{query.error || terms.error || error ? <ThemedText accessibilityRole="alert">{error || query.error || terms.error}</ThemedText> : null}</ScreenShell>;
}
