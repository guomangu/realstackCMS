import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { CrmPanel } from '@/cms/studio/crm-panel';
export default function CrmScreen() { const {siteSlug}=useLocalSearchParams<{siteSlug:string}>(),theme=useTheme(); return <View style={{flex:1,backgroundColor:theme.background}}><ThemedText type="title" style={{padding:16}}>CRM & Newsletters</ThemedText><CrmPanel siteSlug={siteSlug}/></View>; }
