import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
const colors: Record<string, string> = { Publié: '#328048', Programmé: '#d9822f', Désactivé: '#687081', Expiré: '#d02b20' };
export function CraftStatusPill({ status }: {
    status: string;
}) { return <View style={{ backgroundColor: `${colors[status] ?? colors.Désactivé}20`, paddingHorizontal: 8, borderRadius: 99 }}><ThemedText style={{ color: colors[status] ?? colors.Désactivé }}>{status}</ThemedText></View>; }
