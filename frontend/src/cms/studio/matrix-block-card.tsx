import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';

export type MatrixBlock = {
  id: string;
  type: 'heading_text' | 'image_gallery' | 'quote' | 'kpi_grid' | 'cta_banner' | 'rich_embed';
  enabled: boolean;
  content?: string;
};
type Props = {
  block: MatrixBlock;
  onMove: (direction: number) => void;
  onToggle: () => void;
  onDuplicate: () => void;
  onEdit: () => void;
};
export function MatrixBlockCard({ block, onMove, onToggle, onDuplicate, onEdit }: Props) {
  return <View testID="matrix-block" style={{ padding: 12, borderWidth: 1, borderColor: '#E2E5EB', opacity: block.enabled ? 1 : .5 }}>
    <ThemedText>{block.type}</ThemedText>
    <Pressable accessibilityRole="button" accessibilityLabel="Move up" onPress={() => onMove(-1)}><ThemedText>↑</ThemedText></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Move down" onPress={() => onMove(1)}><ThemedText>↓</ThemedText></Pressable>
    <Pressable accessibilityRole="button" onPress={onToggle}><ThemedText>{block.enabled ? 'Disable' : 'Enable'}</ThemedText></Pressable>
    <Pressable accessibilityRole="button" onPress={onDuplicate}><ThemedText>Duplicate</ThemedText></Pressable>
    <Pressable accessibilityRole="button" onPress={onEdit}><ThemedText>Edit nested item</ThemedText></Pressable>
  </View>;
}
