import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { checkoutPublicCart } from '@/cms/api/cms-commerce-client';
import { ThemedText } from '@/components/themed-text';

export function CheckoutWidget({ siteSlug, title }: { siteSlug: string; title: string }) {
  const [email, setEmail] = useState('');
  const [coupon, setCoupon] = useState('');
  const [message, setMessage] = useState('');
  const submit = () => void checkoutPublicCart(siteSlug, { email, coupon: coupon || undefined })
    .then(() => setMessage('Commande envoyée.'))
    .catch(() => setMessage('Impossible de finaliser la commande.'));
  return <View style={{ gap: 10 }}><ThemedText type="subtitle">{title}</ThemedText>
    <TextInput accessibilityLabel="Email de commande" value={email} onChangeText={setEmail} placeholder="Email" keyboardType="email-address" />
    <TextInput accessibilityLabel="Code coupon" value={coupon} onChangeText={setCoupon} placeholder="Code coupon" />
    <Pressable accessibilityRole="button" onPress={submit}><ThemedText>Finaliser la commande</ThemedText></Pressable>
    {message ? <ThemedText accessibilityRole="alert">{message}</ThemedText> : null}
  </View>;
}
