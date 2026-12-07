import { useState } from 'react';
import { View, TextInput } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function FieldConditionBuilder({ onChange }: {
    onChange: (rule: {
        field: string;
        value: string;
    }) => void;
}) { const [field, setField] = useState(''), [value, setValue] = useState(''); return <View><ThemedText>Show when</ThemedText><TextInput placeholder="Field" value={field} onChangeText={v => { setField(v); onChange({ field: v, value }); }}/><TextInput placeholder="equals" value={value} onChangeText={v => { setValue(v); onChange({ field, value: v }); }}/></View>; }
