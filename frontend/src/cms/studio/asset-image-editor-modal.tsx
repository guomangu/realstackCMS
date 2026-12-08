import { useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { ThemedText } from '@/components/themed-text';

const ratios = ['Original', '1:1', '4:3', '16:9'];

export function AssetImageEditorModal({ visible, url, altText, onClose, onSave }: {
  visible: boolean; url: string; altText: string; onClose: () => void;
  onSave: (edit: { altText: string; ratio: string; rotation: number; flipX: boolean; flipY: boolean }) => void;
}) {
  const { height } = useWindowDimensions();
  const [alt, setAlt] = useState(altText), [ratio, setRatio] = useState('Original');
  const [rotation, setRotation] = useState(0), [flipX, setFlipX] = useState(false), [flipY, setFlipY] = useState(false);
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#0007' }}>
      <ScrollView style={{ maxHeight: Math.max(300, height - 40) }} contentContainerStyle={{ padding: 20, gap: 10, backgroundColor: '#fff' }}>
        <ThemedText type="subtitle">Éditeur d’image</ThemedText>
        <View style={{ height: 220, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', aspectRatio: ratio === '1:1' ? 1 : ratio === '4:3' ? 4 / 3 : ratio === '16:9' ? 16 / 9 : undefined, borderWidth: 1, borderColor: '#ddd' }}>
          <img src={url} alt={alt} style={{ maxWidth: '100%', maxHeight: 210, transform: `rotate(${rotation}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})` }} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {ratios.map(value => <Pressable key={value} accessibilityRole="button" onPress={() => setRatio(value)}><ThemedText>{ratio === value ? '● ' : ''}{value}</ThemedText></Pressable>)}
          <Pressable onPress={() => setRotation(value => (value + 90) % 360)}><ThemedText>Rotation 90°</ThemedText></Pressable>
          <Pressable onPress={() => setFlipX(!flipX)}><ThemedText>Flip H</ThemedText></Pressable>
          <Pressable onPress={() => setFlipY(!flipY)}><ThemedText>Flip V</ThemedText></Pressable>
        </View>
        <TextInput accessibilityLabel="Texte alternatif" value={alt} onChangeText={setAlt} placeholder="Texte alternatif" />
        <Pressable onPress={() => { onSave({ altText: alt, ratio, rotation, flipX, flipY }); onClose(); }}><ThemedText>Appliquer les modifications</ThemedText></Pressable>
        <Pressable onPress={onClose}><ThemedText>Annuler</ThemedText></Pressable>
      </ScrollView>
    </View>
  </Modal>;
}
