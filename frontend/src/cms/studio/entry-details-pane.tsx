import { Pressable, TextInput, View, useWindowDimensions } from 'react-native';
import { CraftStatusPill } from './craft-status-pill';
import { StudioBtn } from './studio-btn';
import { ThemedText } from '@/components/themed-text';
import { craftTokens } from '@/constants/craft-tokens';
const statuses = ['Publié', 'Programmé', 'Brouillon', 'Expiré'];
type Props = { status: string; slug: string; locale?: string; author?: string; published?: string; expires?: string; busy: boolean; onStatus: (value: string) => void; onSave: () => void; onDraft: () => void; onPreview: () => void };
export function EntryDetailsPane(props: Props) {
  const { width } = useWindowDimensions();
  const style = { width: width >= 900 ? 320 : '100%', backgroundColor: craftTokens.card, borderWidth: 1, borderColor: craftTokens.border, padding: 18, gap: 12 } as const;
  return <View style={style} testID="entry-details-pane">
    <View style={{ flexDirection: 'row', gap: 8 }}><StudioBtn disabled={props.busy} onPress={props.onSave}><ThemedText>Enregistrer</ThemedText></StudioBtn><StudioBtn onPress={props.onDraft}><ThemedText>Brouillon</ThemedText></StudioBtn><StudioBtn onPress={props.onPreview}><ThemedText>Aperçu live · ⌘P</ThemedText></StudioBtn></View>
    <ThemedText type="smallBold">Statut</ThemedText><CraftStatusPill status={props.status}/>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{statuses.map(status => <Pressable key={status} accessibilityRole="button" onPress={() => props.onStatus(status)}><ThemedText>{status === props.status ? '● ' : ''}{status}</ThemedText></Pressable>)}</View>
    <ThemedText>Auteur · {props.author || 'Moi'}</ThemedText><ThemedText>Locale · {props.locale || 'Défaut'}</ThemedText>
    <ThemedText>Date de publication</ThemedText><TextInput defaultValue={props.published} placeholder="AAAA-MM-JJ"/>
    <ThemedText>Date d’expiration</ThemedText><TextInput defaultValue={props.expires} placeholder="AAAA-MM-JJ"/>
    <ThemedText>Slug</ThemedText><ThemedText>{props.slug || '—'}</ThemedText>
  </View>;
}
