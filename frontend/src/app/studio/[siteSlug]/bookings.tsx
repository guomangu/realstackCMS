import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { BookingsPanel } from '@/cms/studio/bookings-panel';
export default function BookingsScreen(){const {siteSlug}=useLocalSearchParams<{siteSlug:string}>(),t=useTheme();return <View style={{flex:1,backgroundColor:t.background}}><ThemedText type="title" style={{padding:16}}>Réservations</ThemedText><BookingsPanel siteSlug={siteSlug}/></View>;}
