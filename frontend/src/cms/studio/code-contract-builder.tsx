import { useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from './studio-btn';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { ThemedText } from '@/components/themed-text';
export type CodeProp = { name: string; type: string }; export type CodeSlot = { name: string };
export function CodeContractBuilder({ onChange }: { onChange: (props: CodeProp[], slots: CodeSlot[]) => void }) {
  const [props, setProps] = useState<CodeProp[]>([]); const [slots, setSlots] = useState<CodeSlot[]>([]); const [name, setName] = useState(''); const [kind, setKind] = useState('string');
  const addProp = () => { if (!name.trim()) return; const next = [...props, { name: name.trim(), type: kind }]; setProps(next); setName(''); onChange(next, slots); };
  const addSlot = () => { const next = [...slots, { name: `slot${slots.length + 1}` }]; setSlots(next); onChange(props, next); };
  return <View style={{ gap: 8 }}><FormField label="Nom de prop" value={name} onChangeText={setName} /><ChoiceRow options={['string', 'number', 'boolean', 'color']} selected={kind} onSelect={setKind} /><StudioBtn onPress={addProp}><ThemedText>+ Ajouter Prop</ThemedText></StudioBtn><StudioBtn onPress={addSlot}><ThemedText>+ Ajouter Slot</ThemedText></StudioBtn><ThemedText>{props.map((p) => `${p.name}:${p.type}`).join(' · ')}</ThemedText><ThemedText>{slots.map((s) => s.name).join(' · ')}</ThemedText></View>;
}
