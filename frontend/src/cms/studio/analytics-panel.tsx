import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
type Item={label:string;count:number};
function List({ title, items=[] }: {title:string;items?:Item[]}) { return <View style={{gap:6,marginVertical:8}}><ThemedText type="subtitle">{title}</ThemedText>{items.length?items.map((x,i)=><ThemedText key={`${x.label}-${i}`}>{x.label} · {x.count}</ThemedText>):<ThemedText>Aucune donnée pour cette période.</ThemedText>}</View>; }
export function AnalyticsPanel({data}:{data:{topPages?:Item[];referrers?:Item[];campaigns?:Item[];conversions?:Item[];funnels?:Item[]}}) { return <View><ThemedText type="subtitle">Funnels & UTM breakdown</ThemedText><List title="Étapes du funnel" items={data.funnels}/><List title="Campagnes UTM" items={data.campaigns}/><List title="Top Pages" items={data.topPages}/><List title="Référents" items={data.referrers}/><List title="Événements de conversion" items={data.conversions}/></View>; }
