import { useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { Modal, ScrollView, View } from 'react-native';
import type { CmsField } from '../types';
import { ThemedText } from '@/components/themed-text';
export function ListConfigModal({ visible, fields, initial, initialSort, onSave, onClose }: { visible: boolean; fields: CmsField[]; initial: string[]; initialSort: string; onSave: (columns: string[], sort: string) => void; onClose: () => void }) {
  const [columns, setColumns] = useState(initial); const [sort, setSort] = useState(initialSort);
  const toggle = (name: string) => setColumns((current) => current.includes(name) ? current.filter((value) => value !== name) : [...current, name]);
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#0008', padding: 20 }}><View style={{ backgroundColor: 'white', padding: 20, gap: 12 }}><ThemedText type="smallBold">Colonnes visibles</ThemedText><ScrollView>{fields.map((field) => <StudioBtn key={field.name} onPress={() => toggle(field.name)}><ThemedText>{columns.includes(field.name) ? '☑' : '□'} {field.label}</ThemedText></StudioBtn>)}</ScrollView><ThemedText>Tri par défaut : {sort}</ThemedText><View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn onPress={() => setSort('updatedAt')}><ThemedText>Modifié</ThemedText></StudioBtn><StudioBtn onPress={() => setSort('createdAt')}><ThemedText>Créé</ThemedText></StudioBtn></View><StudioBtn onPress={() => { onSave(columns, sort); onClose(); }}><ThemedText>Enregistrer</ThemedText></StudioBtn><StudioBtn onPress={onClose}><ThemedText>Fermer</ThemedText></StudioBtn></View></View></Modal>;
}
