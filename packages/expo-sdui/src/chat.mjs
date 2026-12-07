export const normalizeLiveChatNode=(n={})=>({...n,type:'ui.live_chat',props:{...(n.props||{})}})
export const buildChatMessagePayload=(name,body)=>({senderName:String(name||'').trim(),body:String(body||'').trim()})
