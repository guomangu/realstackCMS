import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useMemo, useState } from 'react';
import { ThemedText } from '@/components/themed-text';
import { craftSidebarGroups } from './craft-sidebar-data';
export function CraftLauncher({ visible, slug, onClose, onSelect }: {
    visible: boolean;
    slug: string;
    onClose: () => void;
    onSelect: (route: string) => void;
}) {
    const [query, setQuery] = useState('');
    const links = useMemo(() => craftSidebarGroups(slug).flatMap(group => group.items.map(item => ({ ...item, group: group.title })).filter(item => `${item.label} ${item.group} ${item.hint ?? ''}`.toLowerCase().includes(query.toLowerCase()))), [slug, query]);
    return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'flex-start', paddingTop: 80, backgroundColor: '#0005' }}><View role={'dialog' as never} accessibilityLabel="Search Studio features" style={{ marginHorizontal: 'auto', width: '70%', maxHeight: '80%', padding: 20, gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E5EB' }}><TextInput autoFocus accessibilityLabel="Search Studio features" placeholder="Search all Studio features…" value={query} onChangeText={setQuery}/><ScrollView>{links.map((item, index) => <Pressable accessibilityRole="link" accessibilityLabel={`${item.label} ${item.group}`} key={`${item.route}-${index}`} onPress={() => { onSelect(item.route); onClose(); }}><ThemedText>{item.label} · {item.group}</ThemedText></Pressable>)}</ScrollView></View></View></Modal>;
}
