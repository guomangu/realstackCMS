import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';

export type LayoutField = { name: string; tabName: string | null; widthPct: 25 | 50 | 75 | 100 };
const tabs = ['Contenu', 'SEO & Partage', 'Relations & API'];
export function FieldLayoutDesigner({ fields, onChange }: { fields: LayoutField[]; onChange: (fields: LayoutField[]) => void }) {
  const [active, setActive] = useState(tabs[0]);
  return <View testID="field-layout-designer">
    {tabs.map(tab => <Pressable accessibilityRole="tab" accessibilityState={{ selected: active === tab }} key={tab} onPress={() => setActive(tab)}><ThemedText>{tab}</ThemedText></Pressable>)}
    {fields.filter(field => field.tabName === active).map((field) => <View key={field.name} testID="selected-field" accessibilityValue={{ text: String(field.widthPct) }}>
      <ThemedText>{field.name}</ThemedText>
      {([25, 50, 75, 100] as const).map(widthPct => <Pressable accessibilityRole="button" accessibilityState={{ selected: field.widthPct === widthPct }} key={widthPct} onPress={() => onChange(fields.map(item => item.name === field.name ? { ...item, widthPct } : item))}>
        <ThemedText>{widthPct}%</ThemedText>
      </Pressable>)}
    </View>)}
    <ThemedText>Reusable Fields + Add existing</ThemedText>
  </View>;
}
