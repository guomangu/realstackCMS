import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { GlassSurface } from '@/components/glass-surface';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useTheme } from '@/hooks/use-theme';
import { SmartTable, listAdminTables, queryAdminTableRows, upsertAdminTable } from '@/cms/api/cms-smart-tables-client';

type Sort = { column: string; direction: 'asc' | 'desc' };
export default function SmartTablesScreen() {
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); const theme = useTheme();
  const [items, setItems] = useState<SmartTable[]>([]); const [selectedId, setSelectedId] = useState('');
  const [queryResult, setQueryResult] = useState<{ tableId: string; rows: { key: string; data: Record<string, unknown> }[] }>({ tableId: '', rows: [] });
  const [name, setName] = useState(''); const [columnsInput, setColumnsInput] = useState('Nom, Statut');
  const [filter, setFilter] = useState(''); const [sorts, setSorts] = useState<Sort[]>([]); const [pinned, setPinned] = useState<string[]>([]);
  const load = () => listAdminTables(siteSlug).then((result) => { const tables = result.items ?? []; setItems(tables); setSelectedId((id) => id || tables[0]?.id || ''); }).catch(() => {});
  useEffect(() => { void load(); }, [siteSlug]);
  useEffect(() => { if (!selectedId) return; void queryAdminTableRows(siteSlug, selectedId, { sort: sorts.map(({ column, direction }) => ({ field: column, direction })), limit: 10000 }).then((result) => setQueryResult({ tableId: selectedId, rows: result.rows })).catch(() => setQueryResult({ tableId: selectedId, rows: [] })); }, [siteSlug, selectedId, sorts]);
  const selected = items.find((table) => table.id === selectedId); const columns = selected?.columns ?? [], rows = queryResult.tableId === selectedId ? queryResult.rows : [];
  const filteredRows = useMemo(() => {
    const needle = filter.trim().toLowerCase(); const matched = needle ? rows.filter(({ data }) => columns.some((column) => String(data[column] ?? '').toLowerCase().includes(needle))) : rows;
    return matched;
  }, [rows, columns, filter]);
  const create = () => { const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!slug) return; void upsertAdminTable(siteSlug, { name: name.trim(), slug, columns: columnsInput.split(',').map((column) => column.trim()).filter(Boolean) }).then(() => { setName(''); void load(); }); };
  const toggleSort = (column: string) => setSorts((current) => { const old = current.find((item) => item.column === column); return old ? current.map((item) => item.column === column ? { ...item, direction: item.direction === 'asc' ? 'desc' : 'asc' } : item) : [...current, { column, direction: 'asc' }]; });
  const togglePin = (column: string) => setPinned((current) => current.includes(column) ? current.filter((item) => item !== column) : [...current, column]);
  const exportCsv = () => { if (!selected) return; const exportColumns = [...pinned, ...columns.filter((column) => !pinned.includes(column))]; const quote = (value: unknown) => { const raw = String(value ?? ''), safe = /^[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw; return `"${safe.replace(/"/g, '""')}"`; }; const csv = [exportColumns.map(quote).join(','), ...filteredRows.map(({ data }) => exportColumns.map((column) => quote(data[column])).join(','))].join('\r\n');
    if (typeof document !== 'undefined') { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); link.download = `${selected.name}.csv`; link.click(); URL.revokeObjectURL(link.href); }
  };
  const chip = (label: string, action: () => void) => <Pressable key={label} accessibilityRole="button" onPress={action} style={{ padding: 8, backgroundColor: theme.surface, borderRadius: 6 }}><ThemedText>{label}</ThemedText></Pressable>;
  return <ScreenShell title="Tables intelligentes"><ScrollView contentContainerStyle={{ width: '100%', gap: 12 }}>
    <GlassSurface style={{ gap: 8 }}><ThemedText type="subtitle">Nouvelle table</ThemedText><TextInput value={name} onChangeText={setName} placeholder="Nom de table"/><TextInput value={columnsInput} onChangeText={setColumnsInput} placeholder="Colonnes séparées par des virgules"/><StudioBtn onPress={create}><ThemedText>Créer une table</ThemedText></StudioBtn></GlassSurface>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{items.map((table) => chip(table.name, () => { setSelectedId(table.id); setSorts([]); setPinned([]); }))}</View>
    {selected ? <GlassSurface style={{ gap: 10 }}><ThemedText type="subtitle">{selected.name} · {filteredRows.length} ligne(s)</ThemedText>
      <TextInput value={filter} onChangeText={setFilter} placeholder="Filtrer les lignes"/><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{columns.map((column) => <View key={column} style={{ flexDirection: 'row', gap: 4 }}>{chip(`${sorts.find((sort) => sort.column === column) ? `↕${sorts.findIndex((sort) => sort.column === column) + 1} ` : ''}${column}`, () => toggleSort(column))}{chip(pinned.includes(column) ? `📌 ${column}` : `Épingler ${column}`, () => togglePin(column))}</View>)}</View>
      <StudioBtn onPress={exportCsv}><ThemedText>Exporter le filtre en CSV</ThemedText></StudioBtn>
      {filteredRows.map(({ key, data }) => <View key={key} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 8, borderBottomWidth: 1, borderColor: theme.border }}>{[...pinned, ...columns.filter((column) => !pinned.includes(column))].map((column) => <ThemedText key={column}>{column}: {String(data[column] ?? '—')}</ThemedText>)}</View>)}
    </GlassSurface> : null}
  </ScrollView></ScreenShell>;
}
