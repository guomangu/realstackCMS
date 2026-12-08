import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { KnowledgeItem, listAdminKnowledge, upsertAdminKnowledge } from '@/cms/api/cms-knowledge-client';

export function KnowledgePanel({ siteSlug }: { siteSlug: string }) {
  const theme = useTheme();
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [definition, setDefinition] = useState('');
  const load = () => listAdminKnowledge(siteSlug).then((result) => setItems(result.items ?? [])).catch(() => {});
  useEffect(() => { void load(); }, [siteSlug]);
  const filtered = useMemo(() => items.filter((item) => `${item.term} ${item.definition} ${item.question ?? ''} ${item.answer ?? ''}`.toLowerCase().includes(search.toLowerCase())), [items, search]);
  const tree = useMemo(() => filtered.reduce<Record<string, KnowledgeItem[]>>((result, item) => {
    const root = item.term.split(/[/>:]/)[0].trim() || 'Général';
    (result[root] ??= []).push(item); return result;
  }, {}), [filtered]);
  return <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}><ThemedText type="subtitle">Arbre de connaissances</ThemedText>
    <TextInput value={search} onChangeText={setSearch} placeholder="Recherche instantanée" accessibilityLabel="Rechercher dans les connaissances" />
    <TextInput value={term} onChangeText={setTerm} placeholder="Terme ou question" />
    <TextInput value={definition} onChangeText={setDefinition} placeholder="Définition ou réponse" multiline />
    <Pressable accessibilityRole="button" onPress={() => void upsertAdminKnowledge(siteSlug, { term, definition }).then(load)} style={{ padding: 9, backgroundColor: theme.surface }}><ThemedText>Ajouter à la base</ThemedText></Pressable>
    {Object.entries(tree).map(([root, children]) => <View key={root} style={{ gap: 6, padding: 10, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.surface }}>
      <ThemedText type="subtitle">▾ {root}</ThemedText>{children.map((item) => <ThemedText key={item.id} style={{ paddingLeft: 16 }}>{item.term} · {item.definition}</ThemedText>)}
    </View>)}
  </ScrollView>;
}
