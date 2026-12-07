export const normalizeClassifiedsBoardNode=(n={})=>({...n,type:'ui.classifieds_board',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||20)}})
export const buildClassifiedInquiryPayload=(email,message)=>({senderEmail:String(email||'').trim().toLowerCase(),message:String(message||'').trim()})
