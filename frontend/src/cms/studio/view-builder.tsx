import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ChoiceRow } from './choice-row';
import {
  FILTER_OPS,
  FILTER_OP_LABELS,
  SORT_DIRECTIONS,
  rowsToViewConfig,
  sortToString,
  type FilterRow,
  type SortDirection,
  type ViewBuilderState,
} from './view-query-builder';
import type { CmsEntityType } from '../types';

const LIMIT_PRESETS = ['10', '20', '50', '100'];

/** Constructeur visuel de vue (docs/14 §6) : briques numérotées, zéro code, listes uniquement. */
export function ViewBuilder({
  entity,
  initial,
  onPreview,
  onSave,
}: {
  entity: CmsEntityType | null;
  /** État initial en édition (vue existante rechargée via viewConfigToState). */
  initial?: ViewBuilderState | null;
  onPreview: (config: Record<string, unknown>) => void;
  onSave: (config: Record<string, unknown>) => void;
}) {
  const theme = useTheme();
  const [rows, setRows] = useState<FilterRow[]>(initial?.rows ?? [{ field: '', op: '$eq', value: '' }]);
  const [sortField, setSortField] = useState(initial?.sort ?? '');
  const [sortDir, setSortDir] = useState<SortDirection>(initial?.sortDir ?? 'croissant');
  const [limit, setLimit] = useState(String(initial?.limit ?? 20));

  const fields = entity?.fields ?? [];
  const fieldLabels = fields.map((f) => f.label || f.name);
  const labelToName = (label: string) => fields.find((f) => (f.label || f.name) === label)?.name ?? label;
  const opLabels = FILTER_OPS.map((op) => FILTER_OP_LABELS[op]);

  const setRow = (i: number, patch: Partial<FilterRow>) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const config = entity ? rowsToViewConfig(entity.uid, rows, sortToString(sortField, sortDir), Number(limit) || 20) : null;

  return (
    <View style={styles.stack}>
      <ThemedText type="smallBold">2. Quelles conditions ?</ThemedText>
      <ThemedText style={[styles.hint, { color: theme.textSecondary }]}>Ajoutez des règles : seules les fiches qui les remplissent seront affichées.</ThemedText>
      {rows.map((row, i) => (
        <GlassSurface key={i} depth={3} style={styles.brick}>
          <ChoiceRow options={fieldLabels.length ? fieldLabels : ['(créez d’abord un champ)']} selected={fields.find((f) => f.name === row.field)?.label || fields.find((f) => f.name === row.field)?.name || ''} onSelect={(label) => setRow(i, { field: labelToName(label) })} />
          <ChoiceRow options={opLabels} selected={FILTER_OP_LABELS[row.op]} onSelect={(label) => setRow(i, { op: (FILTER_OPS.find((op) => FILTER_OP_LABELS[op] === label) ?? '$eq') as FilterRow['op'] })} />
          {row.op !== '$null' ? (
            <TextInput
              style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]}
              value={row.value}
              onChangeText={(v) => setRow(i, { value: v })}
              placeholder="valeur (ex. En stock, 50, 2026-01-01)"
              placeholderTextColor={theme.textSecondary}
            />
          ) : null}
          <Pressable accessibilityRole="button" onPress={() => setRows(rows.filter((_, idx) => idx !== i))} style={styles.remove}>
            <ThemedText style={{ color: theme.danger }}>✕ Retirer cette règle</ThemedText>
          </Pressable>
        </GlassSurface>
      ))}
      <Pressable accessibilityRole="button" onPress={() => setRows([...rows, { field: '', op: '$eq', value: '' }])}>
        <ThemedText style={{ color: theme.accent, fontWeight: '600' }}>+ Ajouter une condition</ThemedText>
      </Pressable>

      <ThemedText type="smallBold">3. Dans quel ordre ?</ThemedText>
      <ChoiceRow options={['aucun tri', ...fieldLabels]} selected={sortField ? fields.find((f) => f.name === sortField)?.label || sortField : 'aucun tri'} onSelect={(label) => setSortField(label === 'aucun tri' ? '' : labelToName(label))} />
      {sortField ? <ChoiceRow options={[...SORT_DIRECTIONS]} selected={sortDir} onSelect={(d) => setSortDir(d as SortDirection)} /> : null}

      <ThemedText type="smallBold">4. Combien en afficher ?</ThemedText>
      <ChoiceRow options={LIMIT_PRESETS} selected={limit} onSelect={setLimit} />

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" disabled={!config} onPress={() => config && onPreview(config)} style={[styles.button, { backgroundColor: theme.accent, opacity: config ? 1 : 0.5 }]}>
          <ThemedText style={styles.buttonText}>Voir le résultat</ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={!config} onPress={() => config && onSave(config)} style={[styles.button, styles.save, { borderColor: theme.glassBorder, opacity: config ? 1 : 0.5 }]}>
          <ThemedText style={{ color: theme.text }}>Enregistrer cette liste</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.two },
  hint: { fontSize: 14, marginTop: -Spacing.one },
  brick: { padding: Spacing.two, gap: Spacing.two },
  input: { minHeight: 48, borderRadius: Radius.input, borderWidth: 1, paddingHorizontal: Spacing.three, fontSize: 16 },
  remove: { minHeight: 48, justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  button: { minHeight: 48, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center' },
  save: { backgroundColor: 'transparent', borderWidth: 1 },
  buttonText: { color: '#ffffff', fontWeight: '600' },
});
