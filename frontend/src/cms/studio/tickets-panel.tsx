import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { Ticket, listAdminTickets, replyAdminTicket, updateAdminTicketStatus } from '@/cms/api/cms-tickets-client';

type Feedback = { message: string; error: boolean };
const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

export function TicketsPanel({ siteSlug }: { siteSlug: string }) {
  const theme = useTheme();
  const inputTheme = { backgroundColor: theme.glass, color: theme.text, borderColor: theme.textSecondary };
  const [items, setItems] = useState<Ticket[]>([]), [filter, setFilter] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({}), [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true), [listError, setListError] = useState('');
  const [loadedSite, setLoadedSite] = useState(siteSlug);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const pendingRef = useRef(new Set<string>()), requestRef = useRef(0);
  const load = useCallback(() => {
    const request = ++requestRef.current;
    return listAdminTickets(siteSlug).then(result => {
      if (request === requestRef.current) { setItems(result.items ?? []); setListError(''); }
    }).catch(error => {
      if (request === requestRef.current) { setItems([]); setListError(errorMessage(error, 'Impossible de charger les tickets.')); }
    }).finally(() => {
      if (request === requestRef.current) { setLoading(false); setLoadedSite(siteSlug); }
    });
  }, [siteSlug]);
  useEffect(() => { void load(); return () => { requestRef.current += 1; }; }, [load]);
  const reload = () => { setLoading(true); setListError(''); return load(); };

  const run = async (key: string, action: () => Promise<unknown>, success: string, afterSuccess?: () => void) => {
    if (pendingRef.current.has(key)) return;
    pendingRef.current.add(key); setPending(new Set(pendingRef.current)); setFeedback(null);
    try { await action(); afterSuccess?.(); setFeedback({ message: success, error: false }); await reload(); }
    catch (error) { setFeedback({ message: errorMessage(error, 'Action impossible.'), error: true }); }
    finally { pendingRef.current.delete(key); setPending(new Set(pendingRef.current)); }
  };
  const sendReply = (ticket: Ticket) => {
    const body = (drafts[ticket.id] ?? '').trim();
    if (!body) { setFeedback({ message: 'Saisissez une réponse avant de l’envoyer.', error: true }); return; }
    void run(`reply:${ticket.id}`, () => replyAdminTicket(siteSlug, ticket.id, { body }), 'Réponse envoyée.', () => setDrafts(current => ({ ...current, [ticket.id]: '' })));
  };

  const visibleItems = items.filter(ticket => !filter.trim() || ticket.status.toLowerCase().includes(filter.trim().toLowerCase()));
  const isLoading = loading || loadedSite !== siteSlug;
  const visibleError = loadedSite === siteSlug ? listError : '';
  return <ScrollView contentContainerStyle={{ padding: 16, gap: 9 }}>
    <ThemedText type="subtitle">Demandes de support</ThemedText>
    <TextInput accessibilityLabel="Filtrer les tickets par statut" value={filter} onChangeText={setFilter} placeholder="Filtrer par statut" placeholderTextColor={theme.textSecondary} style={[styles.input, inputTheme]} />
    {feedback ? <ThemedText accessibilityRole={feedback.error ? 'alert' : undefined} accessibilityLiveRegion={feedback.error ? 'assertive' : 'polite'}>{feedback.message}</ThemedText> : null}
    {isLoading ? <ThemedText accessibilityLiveRegion="polite">Chargement des tickets…</ThemedText> : null}
    {visibleError ? <View accessibilityLiveRegion="assertive"><ThemedText accessibilityRole="alert">{visibleError}</ThemedText><StudioBtn onPress={() => void reload()}><ThemedText>Réessayer</ThemedText></StudioBtn></View> : null}
    {!isLoading && !visibleError && items.length === 0 ? <ThemedText>Aucun ticket.</ThemedText> : null}
    {!isLoading && !visibleError && items.length > 0 && visibleItems.length === 0 ? <ThemedText>Aucun ticket pour ce filtre.</ThemedText> : null}
    {!visibleError && loadedSite === siteSlug ? visibleItems.map(ticket => {
      const replyKey = `reply:${ticket.id}`, statusKey = `status:${ticket.id}`;
      return <View key={ticket.id} style={{ gap: 6 }}>
        <ThemedText>{ticket.subject} · {ticket.customerEmail ?? ''} · {ticket.status}</ThemedText>
        <TextInput accessibilityLabel={`Réponse au ticket ${ticket.subject}`} value={drafts[ticket.id] ?? ''} onChangeText={value => setDrafts(current => ({ ...current, [ticket.id]: value }))} placeholder="Votre réponse" placeholderTextColor={theme.textSecondary} style={[styles.input, styles.multiline, inputTheme]} multiline />
        <StudioBtn disabled={pending.has(replyKey) || !(drafts[ticket.id] ?? '').trim()} onPress={() => sendReply(ticket)}><ThemedText>{pending.has(replyKey) ? 'Envoi…' : 'Répondre'}</ThemedText></StudioBtn>
        {(['open', 'in_progress', 'resolved', 'closed'] as const).map(status => <StudioBtn key={status} disabled={pending.has(statusKey)} onPress={() => void run(statusKey, () => updateAdminTicketStatus(siteSlug, ticket.id, status), `Statut mis à jour : ${status}.`)}><ThemedText>{pending.has(statusKey) ? 'Mise à jour…' : status}</ThemedText></StudioBtn>)}
      </View>;
    }) : null}
  </ScrollView>;
}

const styles = StyleSheet.create({
  input: { minHeight: 48, borderRadius: Radius.input, borderWidth: 1, paddingHorizontal: Spacing.three, fontSize: 16 },
  multiline: { minHeight: 90, paddingVertical: Spacing.two, textAlignVertical: 'top' },
});
