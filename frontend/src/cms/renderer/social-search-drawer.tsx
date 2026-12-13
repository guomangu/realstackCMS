import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { SiteSearchBar } from './site-search-bar';

export function SocialSearchDrawer({ siteSlug }: { siteSlug: string }) {
  const [visible, setVisible] = useState(false), active = useRef(false);
  const open = () => { active.current = true; setVisible(true); }, close = () => { active.current = false; setVisible(false); };
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const escape = (event: KeyboardEvent) => { if (active.current && event.key === 'Escape') { event.preventDefault(); active.current = false; setVisible(false); } };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, []);
  return <>
    <Pressable testID="social-search-open" accessibilityRole="button" onPress={open} style={styles.open}><ThemedText>Rechercher et filtrer</ThemedText></Pressable>
    <Modal visible={visible} transparent animationType="none" onRequestClose={close}><View style={styles.overlay}>
      <View testID="social-search-dialog" role={'dialog' as never} accessibilityLabel="Rechercher et filtrer" style={styles.dialog}>
        <View style={styles.heading}><ThemedText type="subtitle">Rechercher et filtrer</ThemedText><Pressable accessibilityRole="button" onPress={close} style={styles.close}><ThemedText>Fermer</ThemedText></Pressable></View>
        <ScrollView><SiteSearchBar siteSlug={siteSlug}/></ScrollView>
      </View>
    </View></Modal>
  </>;
}
const styles = StyleSheet.create({ open: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e7e5e4' }, overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18, backgroundColor: '#18151299' }, dialog: { width: '100%', maxWidth: 620, maxHeight: '90%', backgroundColor: '#fff', borderRadius: 18, padding: 18, gap: 12 }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: '#e7e5e4', borderRadius: 10 } });
