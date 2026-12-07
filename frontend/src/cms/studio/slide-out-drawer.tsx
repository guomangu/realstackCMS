import { Modal, Pressable, View } from 'react-native';
import type { ReactNode } from 'react';
import { ThemedText } from '@/components/themed-text';
export function SlideOutDrawer({ visible, title, onClose, children }: {
    visible: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
}) { return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View testID="slide-out-drawer" style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0005' }}><View style={{ backgroundColor: 'white', padding: 24, minHeight: '70%' }}><Pressable accessibilityRole="button" onPress={onClose}><ThemedText>Close × {title}</ThemedText></Pressable>{children}</View></View></Modal>; }
