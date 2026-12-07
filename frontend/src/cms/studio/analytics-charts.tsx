import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
export function AnalyticsChart({ buckets = [] }: { buckets?: { label: string; views: number }[] }) {
 const theme=useTheme(), max=Math.max(1,...buckets.map(x=>x.views));
 return <View accessibilityLabel="Graphique des vues" style={{flexDirection:'row',height:150,alignItems:'flex-end',gap:8}}>{buckets.map((b,i)=><View key={`${b.label}-${i}`} style={{flex:1,alignItems:'center',gap:4}}><View style={{width:'100%',height:`${Math.max(4,b.views/max*100)}%`,backgroundColor:theme.accent,borderRadius:4}}/><ThemedText type="small">{b.label}</ThemedText></View>)}</View>;
}
