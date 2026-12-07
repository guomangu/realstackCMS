import { Modal, TextInput, Pressable, View } from 'react-native';
import { useMemo, useState } from 'react';
import { SlideOutDrawer } from './slide-out-drawer';
import { ThemedText } from '@/components/themed-text';
export function RelationPickerModal({ visible, items, onSelect, onClose, onCreate }: {
    visible: boolean;
    items: {
        id: string;
        title: string;
        status?: string;
    }[];
    onSelect: (id: string) => void;
    onClose: () => void;
    onCreate?: () => void;
}) { const [q, setQ] = useState(''), [create, setCreate] = useState(false); const shown = useMemo(() => items.filter(x => x.title.toLowerCase().includes(q.toLowerCase())), [items, q]); return <Modal visible={visible} transparent onRequestClose={onClose}><View style={{ margin: 20, padding: 16, backgroundColor: 'white' }}><TextInput placeholder="Search instantly" value={q} onChangeText={setQ}/>{shown.map(x => <Pressable key={x.id} onPress={() => onSelect(x.id)}><ThemedText>● {x.title} · {x.status ?? 'draft'}</ThemedText></Pressable>)}<Pressable onPress={() => setCreate(true)}><ThemedText>+ Nouvel élément</ThemedText></Pressable><SlideOutDrawer visible={create} title="Create item" onClose={() => setCreate(false)}><Pressable onPress={() => { onCreate?.(); setCreate(false); }}><ThemedText>Create and link</ThemedText></Pressable></SlideOutDrawer><Pressable onPress={onClose}><ThemedText>Close</ThemedText></Pressable></View></Modal>; }
