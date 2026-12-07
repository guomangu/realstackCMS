import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import type { MatrixBlock } from './matrix-block-card';
export function MatrixCardGrid({ blocks, onOpen }: { blocks: MatrixBlock[]; onOpen: (id: string) => void }) {
  const last = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
    {blocks.map(block => <Pressable key={block.id} accessibilityRole="button" style={{ width: 180, minHeight: 128, padding: 12, borderWidth: 1, borderColor: '#E2E5EB', backgroundColor: '#FFFFFF' }} onPress={() => {
      const now = Date.now();
      if (last.current.id === block.id && now - last.current.time < 350) onOpen(block.id);
      last.current = { id: block.id, time: now };
    }}>
      <ThemedText>{block.type === 'image_gallery' ? '▧' : block.type === 'quote' ? '❝' : '▤'}</ThemedText>
      <ThemedText>{block.content || block.type.replace('_', ' ')}</ThemedText>
      <ThemedText>{block.enabled ? '● Active' : '● Disabled'}</ThemedText>
    </Pressable>)}
  </View>;
}
