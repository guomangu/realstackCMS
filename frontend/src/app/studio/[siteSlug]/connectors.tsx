import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { ConnectorsPanel } from '@/cms/studio/connectors-panel';
export default function ConnectorsScreen(){const {siteSlug}=useLocalSearchParams<{siteSlug:string}>(),t=useTheme();return <View style={{flex:1,backgroundColor:t.background}}><ThemedText type="title" style={{padding:16}}>Fédération & Connecteurs</ThemedText><ConnectorsPanel siteSlug={siteSlug}/></View>;}
