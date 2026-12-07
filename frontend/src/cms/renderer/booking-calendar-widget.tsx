import { useEffect,useState } from 'react';
import { View,TextInput,Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { BookingService,createPublicBooking,getBookingAvailability,listPublicBookingServices } from '@/cms/api/cms-bookings-client';
export function BookingCalendarWidget({siteSlug}:{siteSlug:string}) {
 const [services,S]=useState<BookingService[]>([]),[serviceId,I]=useState(''),[date,D]=useState(''),[email,E]=useState(''),[slots,A]=useState<string[]>([]),[message,M]=useState('');
 useEffect(()=>{listPublicBookingServices(siteSlug).then(r=>S(r.items??[])).catch(()=>{});},[siteSlug]);
 useEffect(()=>{if(serviceId&&date)getBookingAvailability(siteSlug,serviceId,date).then(r=>A(r.slots??[])).catch(()=>A([]));},[siteSlug,serviceId,date]);
 return <View testID="booking-calendar-widget" style={{gap:8}}><ThemedText type="subtitle">Réserver un créneau</ThemedText>{services.map(s=><Pressable key={s.id} onPress={()=>I(s.id)}><ThemedText>{serviceId===s.id?'● ':''}{s.title}</ThemedText></Pressable>)}<TextInput value={date} onChangeText={D} placeholder="Date (AAAA-MM-JJ)"/><TextInput value={email} onChangeText={E} placeholder="Votre email"/>{slots.map(slot=><Pressable key={slot} onPress={()=>void createPublicBooking(siteSlug,{serviceId,startsAt:slot,email}).then(()=>M('Réservation créée.')).catch(()=>M('Créneau indisponible.'))}><ThemedText>{slot}</ThemedText></Pressable>)}<ThemedText>{message}</ThemedText></View>;
}
