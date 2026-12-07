import { View, Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function MediaReplacePanel({ onReplace }: {
    onReplace: () => void;
}) { return <View><Pressable onPress={onReplace}><ThemedText>Replace file in place · preserve links</ThemedText></Pressable></View>; }
