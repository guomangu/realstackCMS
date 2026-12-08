import { useEffect, useState } from 'react';
import { View, TextInput, Pressable, ScrollView } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { GlassSurface } from '@/components/glass-surface';
import { useTheme } from '@/hooks/use-theme';
import { CommerceOrder, Product, createAdminCoupon, listAdminOrders, listAdminProducts, updateAdminOrderStatus, upsertAdminProduct } from '@/cms/api/cms-commerce-client';
import { AbandonedCart, listAdminAbandonedCarts, recoverAdminAbandonedCart } from '@/cms/api/cms-abandoned-carts-client';
import { createAdminGiftCard, listAdminGiftCards, type GiftCard } from '@/cms/api/cms-loyalty-client';

type Tab = 'produits' | 'commandes' | 'paniers' | 'cadeaux';
export function CommercePanel({ siteSlug }: { siteSlug: string }) {
  const theme = useTheme(); const [tab, setTab] = useState<Tab>('produits');
  const [products, setProducts] = useState<Product[]>([]); const [orders, setOrders] = useState<CommerceOrder[]>([]);
  const [carts, setCarts] = useState<AbandonedCart[]>([]); const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [title, setTitle] = useState(''); const [slug, setSlug] = useState(''); const [price, setPrice] = useState(''); const [stock, setStock] = useState('');
  const [code, setCode] = useState(''); const [percent, setPercent] = useState(''); const [giftAmount, setGiftAmount] = useState('');
  const refresh = () => { listAdminProducts(siteSlug).then(x => setProducts(x.items ?? [])).catch(() => {}); listAdminOrders(siteSlug).then(x => setOrders(x.items ?? [])).catch(() => {}); listAdminAbandonedCarts(siteSlug).then(x => setCarts(x.items ?? [])).catch(() => {}); listAdminGiftCards(siteSlug).then(x => setGiftCards(x.items ?? [])).catch(() => {}); };
  useEffect(() => { refresh(); }, [siteSlug]);
  const input = (value: string, change: (text: string) => void, hint: string) => <TextInput value={value} onChangeText={change} placeholder={hint} placeholderTextColor={theme.textSecondary} style={{ padding: 10, borderWidth: 1, borderColor: theme.border, color: theme.text }} />;
  const button = (label: string, action: () => void) => <Pressable accessibilityRole="button" onPress={action} style={{ padding: 10, backgroundColor: theme.surface, borderRadius: 6 }}><ThemedText>{label}</ThemedText></Pressable>;
  const tabs: [Tab, string][] = [['produits', 'Produits'], ['commandes', 'Commandes'], ['paniers', 'Paniers abandonnés'], ['cadeaux', 'Cartes cadeaux']];
  return <ScrollView contentContainerStyle={{ gap: 10, padding: 16 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{tabs.map(([id, label]) => <View key={id}>{button(`${tab === id ? '● ' : ''}${label}`, () => setTab(id))}</View>)}</View>
    {tab === 'produits' ? <GlassSurface style={{ gap: 8 }}><ThemedText type="subtitle">Catalogue & coupons</ThemedText>{input(title, setTitle, 'Titre')}{input(slug, setSlug, 'Identifiant')}{input(price, setPrice, 'Prix en centimes')}{input(stock, setStock, 'Stock')}{button('Créer le produit', () => void upsertAdminProduct(siteSlug, { title, slug, priceCents: Number(price), stock: Number(stock), published: true }).then(refresh))}{products.map(p => <ThemedText key={p.id ?? p.slug}>{p.title} · {p.priceCents} ¢ · stock {p.stock}</ThemedText>)}{input(code, setCode, 'Code coupon')}{input(percent, setPercent, 'Remise en %')}{button('Créer le coupon', () => void createAdminCoupon(siteSlug, { code, percentOff: Number(percent) }))}</GlassSurface> : null}
    {tab === 'commandes' ? orders.map(order => <GlassSurface key={order.id}><ThemedText>{order.id} · {order.status}</ThemedText>{(['confirmed', 'fulfilled', 'cancelled'] as const).map(status => button(status, () => void updateAdminOrderStatus(siteSlug, order.id, status).then(refresh)))}</GlassSurface>) : null}
    {tab === 'paniers' ? <GlassSurface style={{ gap: 8 }}><ThemedText type="subtitle">Paniers abandonnés</ThemedText>{carts.map(cart => <View key={cart.id} style={{ gap: 5 }}><ThemedText>{cart.email ?? cart.id} · {((cart.totalCents ?? 0) / 100).toFixed(2)} € · {cart.items ?? 0} article(s)</ThemedText>{button('Envoyer une relance', () => void recoverAdminAbandonedCart(siteSlug, cart.id).then(refresh))}</View>)}</GlassSurface> : null}
    {tab === 'cadeaux' ? <GlassSurface style={{ gap: 8 }}><ThemedText type="subtitle">Cartes cadeaux</ThemedText>{input(giftAmount, setGiftAmount, 'Valeur en centimes')}{button('Créer une carte cadeau', () => void createAdminGiftCard(siteSlug, { balanceCents: Number(giftAmount) }).then(refresh))}{giftCards.map(card => <ThemedText key={card.id}>{card.code ?? card.id} · {(card.balanceCents / 100).toFixed(2)} € · {card.status ?? 'active'}</ThemedText>)}</GlassSurface> : null}
  </ScrollView>;
}
