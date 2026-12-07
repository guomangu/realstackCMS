export const normalizeFundraiserCardNode=(n={})=>({...n,type:'ui.fundraiser_card',props:{...(n.props||{})}})
export const buildPledgePayload=(name,email,amountCents,tierName)=>({supporterName:String(name||'').trim(),supporterEmail:String(email||'').trim().toLowerCase(),amountCents:Math.max(1,Number(amountCents)||0),...(tierName?{tierName:String(tierName)}:{})})
