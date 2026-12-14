import { Modal, TextInput, Pressable, View } from 'react-native';
import { useState } from 'react';
import { ThemedText } from '@/components/themed-text';
export function NamedDraftModal({ visible, onSave, onClose }: {
    visible: boolean;
    onSave: (name: string, note: string) => void;
    onClose: () => void;
}) { const [name, setName] = useState(''), [note, setNote] = useState(''); return <Modal visible={visible} transparent onRequestClose={onClose}><View style={{ margin: 30, padding: 20, backgroundColor: 'white' }}><TextInput placeholder="Draft name" value={name} onChangeText={setName}/><TextInput placeholder="Notes" value={note} onChangeText={setNote}/><Pressable accessibilityRole="button" onPress={() => onSave(name, note)}><ThemedText>Save named draft</ThemedText></Pressable><Pressable accessibilityRole="button" onPress={onClose}><ThemedText>Cancel</ThemedText></Pressable></View></Modal>; }
