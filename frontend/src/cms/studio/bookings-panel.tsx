import { useEffect,useState } from 'react';
import { View,TextInput,Pressable,ScrollView } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Booking,BookingService,listAdminBookingServices,listAdminBookings,updateAdminBookingStatus,upsertAdminBookingService } from '@/cms/api/cms-bookings-client';
export function BookingsPanel({siteSlug}:{siteSlug:string}) {
 const t=useTheme(),[services,S]=useState<BookingService[]>([]),[bookings,B]=useState<Booking[]>([]),[title,T]=useState(''),[duration,D]=useState('60');
 const load=()=>{listAdminBookingServices(siteSlug).then(x=>S(x.items??[])).catch(()=>{});listAdminBookings(siteSlug).then(x=>B(x.items??[])).catch(()=>{});};
 useEffect(()=>{load();},[siteSlug]);
 const btn=(label:string,fn:()=>void)=><Pressable accessibilityRole="button" onPress={fn} style={{padding:9,backgroundColor:t.surface}}><ThemedText>{label}</ThemedText></Pressable>;
 return <ScrollView contentContainerStyle={{padding:16,gap:10}}><ThemedText type="subtitle">Services de réservation</ThemedText><TextInput value={title} onChangeText={T} placeholder="Nom du service"/><TextInput value={duration} onChangeText={D} placeholder="Durée (minutes)" keyboardType="numeric"/>{btn('Créer le service',()=>void upsertAdminBookingService(siteSlug,{title,durationMinutes:Number(duration)}).then(load))}{services.map(x=><ThemedText key={x.id}>{x.title} · {x.durationMinutes} min</ThemedText>)}<ThemedText type="subtitle">Réservations</ThemedText>{bookings.map(x=><View key={x.id} style={{gap:5}}><ThemedText>{x.customerEmail??x.id} · {x.status}</ThemedText>{(['confirmed','cancelled'] as const).map(s=>btn(s,()=>void updateAdminBookingStatus(siteSlug,x.id,s).then(load)))}</View>)}</ScrollView>;
}
