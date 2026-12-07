import { useEffect, useState } from 'react';
import { View, TextInput, Pressable, ScrollView } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { CommerceOrder, Product, createAdminCoupon, listAdminOrders, listAdminProducts, updateAdminOrderStatus, upsertAdminProduct } from '@/cms/api/cms-commerce-client';
export function CommercePanel({siteSlug}:{siteSlug:string}) {
 const theme=useTheme(),[products,setProducts]=useState<Product[]>([]),[orders,setOrders]=useState<CommerceOrder[]>([]),[title,setTitle]=useState(''),[slug,setSlug]=useState(''),[price,setPrice]=useState(''),[stock,setStock]=useState(''),[code,setCode]=useState(''),[percent,setPercent]=useState('');
 const refresh=()=>{listAdminProducts(siteSlug).then(x=>setProducts(x.items??[])).catch(()=>{});listAdminOrders(siteSlug).then(x=>setOrders(x.items??[])).catch(()=>{});};
 useEffect(()=>{refresh();},[siteSlug]);
 const input=(value:string,onChangeText:(v:string)=>void,placeholder:string)=><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={theme.textSecondary} style={{padding:10,borderWidth:1,borderColor:theme.border,color:theme.text}}/>;
 const button=(label:string,onPress:()=>void)=><Pressable accessibilityRole="button" onPress={onPress} style={{padding:10,backgroundColor:theme.surface,borderRadius:6}}><ThemedText>{label}</ThemedText></Pressable>;
 return <ScrollView contentContainerStyle={{gap:10,padding:16}}><ThemedText type="subtitle">Produits</ThemedText>{input(title,setTitle,'Titre')}{input(slug,setSlug,'Slug')}{input(price,setPrice,'Prix en centimes')}{input(stock,setStock,'Stock')}{button('Créer le produit',()=>void upsertAdminProduct(siteSlug,{title,slug,priceCents:Number(price),stock:Number(stock),published:true}).then(refresh))}{products.map(p=><ThemedText key={p.id??p.slug}>{p.title} · {p.priceCents} ¢ · stock {p.stock}</ThemedText>)}<ThemedText type="subtitle">Coupon</ThemedText>{input(code,setCode,'Code')}{input(percent,setPercent,'Pourcentage')}{button('Créer le coupon',()=>void createAdminCoupon(siteSlug,{code,percentOff:Number(percent)}))}<ThemedText type="subtitle">Commandes</ThemedText>{orders.map(o=><View key={o.id} style={{gap:6}}><ThemedText>{o.id} · {o.status}</ThemedText>{(['confirmed','fulfilled','cancelled'] as const).map(s=>button(s,()=>void updateAdminOrderStatus(siteSlug,o.id,s).then(refresh)))}</View>)}</ScrollView>;
}
