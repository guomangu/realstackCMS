import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

const ratios = ['Original', '1:1', '4:3', '16:9'];

export function AssetImageEditorModal({ visible, url, altText, onClose, onSave }: {
  visible: boolean; url: string; altText: string; onClose: () => void;
  onSave: (edit: { altText: string; ratio: string; rotation: number; flipX: boolean; flipY: boolean }) => void;
}) {
  const { height } = useWindowDimensions();
  const theme = useTheme();
  const [alt, setAlt] = useState(altText), [ratio, setRatio] = useState('Original');
  const [rotation, setRotation] = useState(0), [flipX, setFlipX] = useState(false), [flipY, setFlipY] = useState(false);
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#0007' }}>
      <ScrollView testID="asset-image-editor-panel" style={{ maxHeight: Math.max(300, height - 40), backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1, borderRadius: 12, overflow: 'hidden' }} contentContainerStyle={{ padding: 20, gap: 10 }}>
        <ThemedText type="subtitle" style={{ color: theme.text }}>Éditeur d’image</ThemedText>
        <View style={{ height: 220, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', aspectRatio: ratio === '1:1' ? 1 : ratio === '4:3' ? 4 / 3 : ratio === '16:9' ? 16 / 9 : undefined, borderWidth: 1, borderColor: theme.border }}>
          <img src={url} alt={alt} style={{ maxWidth: '100%', maxHeight: 210, transform: `rotate(${rotation}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})` }} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {ratios.map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: ratio === value }} onPress={() => setRatio(value)} style={[styles.action, { backgroundColor: theme.background, borderColor: theme.border }]}><ThemedText style={{ color: theme.text }}>{ratio === value ? '● ' : ''}{value}</ThemedText></Pressable>)}
          <Pressable accessibilityRole="button" onPress={() => setRotation(value => (value + 90) % 360)} style={[styles.action, { backgroundColor: theme.background, borderColor: theme.border }]}><ThemedText style={{ color: theme.text }}>Rotation 90°</ThemedText></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setFlipX(!flipX)} style={[styles.action, { backgroundColor: theme.background, borderColor: theme.border }]}><ThemedText style={{ color: theme.text }}>Flip H</ThemedText></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setFlipY(!flipY)} style={[styles.action, { backgroundColor: theme.background, borderColor: theme.border }]}><ThemedText style={{ color: theme.text }}>Flip V</ThemedText></Pressable>
        </View>
        <TextInput accessibilityLabel="Texte alternatif" value={alt} onChangeText={setAlt} placeholder="Texte alternatif" placeholderTextColor={theme.textSecondary} style={{ minHeight: 44, padding: 10, color: theme.text, backgroundColor: theme.background, borderColor: theme.border, borderWidth: 1, borderRadius: 8 }} />
        <Pressable accessibilityRole="button" onPress={() => { onSave({ altText: alt, ratio, rotation, flipX, flipY }); onClose(); }} style={[styles.action, { backgroundColor: theme.background, borderColor: theme.accent }]}><ThemedText style={{ color: theme.text }}>Appliquer les modifications</ThemedText></Pressable>
        <Pressable accessibilityRole="button" onPress={onClose} style={[styles.action, { backgroundColor: theme.background, borderColor: theme.border }]}><ThemedText style={{ color: theme.text }}>Annuler</ThemedText></Pressable>
      </ScrollView>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({ action: { minHeight: 40, paddingHorizontal: 10, paddingVertical: 8, justifyContent: 'center', borderWidth: 1, borderRadius: 8 } });
