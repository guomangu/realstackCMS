import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { CommercePanel } from '@/cms/studio/commerce-panel';
export default function CommerceScreen() { const {siteSlug}=useLocalSearchParams<{siteSlug:string}>(),theme=useTheme(); return <View style={{flex:1,backgroundColor:theme.background}}><ThemedText type="title" style={{padding:16}}>Commerce</ThemedText><CommercePanel siteSlug={siteSlug}/></View>; }
