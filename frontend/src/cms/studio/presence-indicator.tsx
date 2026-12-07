import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function PresenceIndicator({ name = 'You' }: {
    name?: string;
}) { return <View accessibilityLabel="Editing presence"><ThemedText>● {name} editing</ThemedText></View>; }
