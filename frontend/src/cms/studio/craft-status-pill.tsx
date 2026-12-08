import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
const states:Record<string,{color:string;shape:string}>={Publié:{color:'#328048',shape:'●'},Programmé:{color:'#d9822f',shape:'◆'},Désactivé:{color:'#687081',shape:'■'},Expiré:{color:'#d02b20',shape:'▲'}};
export function CraftStatusPill({status}:{status:string}) { const state=states[status]??{color:'#687081',shape:'■'};return <View accessibilityLabel={`Statut ${status}`} style={{backgroundColor:`${state.color}20`,paddingHorizontal:8,borderRadius:99}}><ThemedText style={{color:state.color}}><ThemedText accessibilityLabel={`Forme ${state.shape}`} style={{color:state.color}}>{state.shape} </ThemedText>{status}</ThemedText></View>; }
