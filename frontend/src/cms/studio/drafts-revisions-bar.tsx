import { View, Pressable } from 'react-native';
import { useState } from 'react';
import { NamedDraftModal } from './named-draft-modal';
import { ThemedText } from '@/components/themed-text';
export function DraftsRevisionsBar({ onDraft, onRevisions }: {
    onDraft: (name: string, note: string) => void;
    onRevisions: () => void;
}) { const [show, setShow] = useState(false); return <View><Pressable accessibilityRole="button" onPress={() => setShow(true)}><ThemedText>Save named draft</ThemedText></Pressable><Pressable accessibilityRole="button" onPress={onRevisions}><ThemedText>Revision history · Restore</ThemedText></Pressable><NamedDraftModal visible={show} onClose={() => setShow(false)} onSave={(n, note) => { onDraft(n, note); setShow(false); }}/></View>; }
