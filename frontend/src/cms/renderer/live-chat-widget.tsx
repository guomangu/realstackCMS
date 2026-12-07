import { useEffect, useState } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { listPublicChatMessages, sendPublicChatMessage, type ChatMessage } from '@/cms/api/cms-chat-client';

export function LiveChatWidget({ siteSlug }: { siteSlug: string }) {
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const load = () => listPublicChatMessages(siteSlug, 'general', controller.signal)
      .then(result => { if (!controller.signal.aborted) { setItems(result.items ?? []); setError(''); } })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Impossible de charger le chat.'); });
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [siteSlug]);
  const send = async () => {
    const message = body.trim();
    if (!message || sending) return;
    setSending(true); setError('');
    try {
      await sendPublicChatMessage(siteSlug, { body: message });
      setBody('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible d’envoyer le message.');
    } finally { setSending(false); }
  };
  return <View testID="live-chat-widget" style={{ gap: 8 }}>
    <ThemedText type="subtitle">Chat en direct</ThemedText>
    {items.map(item => <ThemedText key={item.id}>{item.author ?? 'Visiteur'}: {item.body}</ThemedText>)}
    <TextInput value={body} onChangeText={setBody} placeholder="Votre message" />
    <Pressable disabled={sending || !body.trim()} accessibilityState={{ disabled: sending || !body.trim() }} onPress={() => void send()}><ThemedText>{sending ? 'Envoi…' : 'Envoyer'}</ThemedText></Pressable>
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
  </View>;
}
