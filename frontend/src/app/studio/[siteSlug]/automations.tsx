import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { AutomationsPanel } from '@/cms/studio/automations-panel';
export default function AutomationsScreen(){const {siteSlug}=useLocalSearchParams<{siteSlug:string}>(),t=useTheme();return <View style={{flex:1,backgroundColor:t.background}}><ThemedText type="title" style={{padding:16}}>Automatisations</ThemedText><AutomationsPanel siteSlug={siteSlug}/></View>;}
