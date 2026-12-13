import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { FormEmbedWidget } from '@/cms/studio/forms/form-embed-widget';
import { ThemedText } from '@/components/themed-text';

export function SocialComposerWidget({ siteSlug, formUid }: { siteSlug: string; formUid: string }) {
  const [visible, setVisible] = useState(false), active = useRef(false);
  const open = () => { active.current = true; setVisible(true); }, close = () => { active.current = false; setVisible(false); };
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const escape = (event: KeyboardEvent) => { if (active.current && event.key === 'Escape') { event.preventDefault(); active.current = false; setVisible(false); } };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, []);
  return <>
    <Pressable testID="social-composer-open" accessibilityRole="button" onPress={open} style={styles.open}><ThemedText style={styles.openText}>Créer une publication</ThemedText></Pressable>
    <Modal visible={visible} transparent animationType="none" onRequestClose={close}>
      <View style={styles.overlay}><View testID="social-composer-dialog" role={'dialog' as never} accessibilityLabel="Créer une publication" style={styles.dialog}>
        <View style={styles.heading}><ThemedText type="subtitle" style={styles.title}>Créer une publication</ThemedText><Pressable accessibilityRole="button" onPress={close} style={styles.close}><ThemedText>Fermer</ThemedText></Pressable></View>
        <ScrollView><FormEmbedWidget siteSlug={siteSlug} formUid={formUid}/></ScrollView>
      </View></View>
    </Modal>
  </>;
}
const styles = StyleSheet.create({
  open: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 16, backgroundColor: '#c13584', alignItems: 'center' }, openText: { color: '#fff', fontWeight: '700' },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18, backgroundColor: '#18151299' }, dialog: { width: '100%', maxWidth: 620, maxHeight: '90%', backgroundColor: '#fff', borderRadius: 18, padding: 20, gap: 16 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, title: { flex: 1, fontSize: 24, lineHeight: 30, color: '#26231f' }, close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: '#e7e5e4', borderRadius: 10 },
});
