import { useState } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { subscribeNewsletter } from '@/cms/api/cms-crm-client';
export function NewsletterSignupWidget({siteSlug}:{siteSlug:string}) {
 const [email,setEmail]=useState(''),[name,setName]=useState(''),[message,setMessage]=useState('');
 const submit=()=>void subscribeNewsletter(siteSlug,{email,name:name||undefined}).then(()=>setMessage('Inscription confirmée.')).catch(()=>setMessage('Inscription impossible.'));
 return <View testID="newsletter-signup-widget" style={{gap:8}}><ThemedText type="subtitle">Newsletter</ThemedText><TextInput value={email} onChangeText={setEmail} placeholder="Votre email" keyboardType="email-address" autoCapitalize="none"/><TextInput value={name} onChangeText={setName} placeholder="Votre nom (facultatif)"/><Pressable accessibilityRole="button" onPress={submit}><ThemedText>S&apos;inscrire</ThemedText></Pressable><ThemedText>{message}</ThemedText></View>;
}
