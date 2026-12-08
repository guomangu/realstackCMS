import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function FooterActionBar({ count, onAction }: { count:number; onAction:(action:'publish'|'unpublish'|'csv'|'json'|'delete')=>void }) {
 if(!count)return null; const actions:[string,'publish'|'unpublish'|'csv'|'json'|'delete'][]=[['Activer','publish'],['Désactiver','unpublish'],['Exporter CSV','csv'],['Exporter JSON','json'],['Supprimer','delete']];
 return <View testID="footer-action-bar" style={{position:'relative',bottom:0,flexDirection:'row',flexWrap:'wrap',gap:8,padding:12,backgroundColor:'#fff',borderWidth:1,borderColor:'#ddd'}}><ThemedText>{count} sélectionné(s)</ThemedText>{actions.map(([label,action])=><Pressable accessibilityRole="button" key={action} onPress={()=>onAction(action)} style={{padding:8}}><ThemedText>{label}</ThemedText></Pressable>)}</View>;
}
