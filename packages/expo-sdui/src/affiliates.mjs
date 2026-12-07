export const normalizeAffiliatePortalNode=(n={})=>({...n,type:'ui.affiliate_portal',props:{...(n.props||{})}})
export const buildReferralPayload=(code,orderRef,amountCents)=>({referralCode:String(code),orderRef:String(orderRef),amountCents:Math.max(0,Number(amountCents)||0)})
