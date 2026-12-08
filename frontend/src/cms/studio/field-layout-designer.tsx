import { useState } from 'react';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { StudioBtn } from './studio-btn';

export type LayoutField = { name: string; tabName: string | null; widthPct: 25 | 50 | 75 | 100 };
const tabs = ['Contenu', 'SEO & Partage', 'Relations & API'];
export function FieldLayoutDesigner({ fields, onChange }: { fields: LayoutField[]; onChange: (fields: LayoutField[]) => void }) {
  const [active, setActive] = useState(tabs[0]); const [layoutFields, setLayoutFields] = useState(fields); const theme = useTheme();
  const visible = layoutFields.filter(field => (field.tabName ?? 'Contenu') === active);
  return <View testID="field-layout-designer" style={{ padding: 14, gap: 12, borderWidth: 1, borderColor: theme.border, borderRadius: 14, backgroundColor: theme.backgroundElement }}>
    <ThemedText type="subtitle">Disposition des champs</ThemedText>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="tablist">
      {tabs.map(tab => <StudioBtn accessibilityRole="tab" accessibilityState={{ selected: active === tab }} variant={active === tab ? 'primary' : 'secondary'} key={tab} onPress={() => setActive(tab)}><ThemedText style={{ color: active === tab ? '#fff' : theme.text }}>{tab}</ThemedText></StudioBtn>)}
    </View>
    <View style={{ gap: 8 }}>{visible.map(field => <View key={field.name} testID="selected-field" accessibilityValue={{ text: String(field.widthPct) }} style={{ padding: 12, gap: 10, borderWidth: 1, borderColor: theme.border, borderRadius: 10, backgroundColor: theme.background }}>
      <ThemedText type="smallBold">{field.name}</ThemedText><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {([25, 50, 75, 100] as const).map(widthPct => <StudioBtn accessibilityLabel={`${field.name} ${widthPct}% de largeur`} accessibilityState={{ selected: field.widthPct === widthPct }} variant={field.widthPct === widthPct ? 'primary' : 'secondary'} key={widthPct} onPress={() => { const next = layoutFields.map(item => item.name === field.name ? { ...item, widthPct } : item); setLayoutFields(next); onChange(next); }}><ThemedText style={{ color: field.widthPct === widthPct ? '#fff' : theme.text }}>{widthPct}%</ThemedText></StudioBtn>)}
      </View></View>)}</View>
  </View>;
}
