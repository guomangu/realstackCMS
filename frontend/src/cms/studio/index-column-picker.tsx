import { View, Switch } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function IndexColumnPicker({ columns, visible, onChange }: {
    columns: string[];
    visible: string[];
    onChange: (v: string[]) => void;
}) { return <View>{columns.map(c => <View key={c}><ThemedText>{c}</ThemedText><Switch value={visible.includes(c)} onValueChange={v => onChange(v ? [...visible, c] : visible.filter(x => x !== c))}/></View>)}</View>; }
