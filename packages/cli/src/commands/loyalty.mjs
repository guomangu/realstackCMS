export async function loyaltyCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='cards')return client.get(`/loyalty/${encodeURIComponent(site)}/gift-cards`);
 if(sub==='create')return client.post(`/loyalty/${encodeURIComponent(site)}/gift-cards`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='redeem')return client.post(`/loyalty/${encodeURIComponent(site)}/redeem`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='account')return client.get(`/loyalty/${encodeURIComponent(site)}/accounts/${encodeURIComponent(args[1]||'')}`);
 if(sub==='adjust')return client.post(`/loyalty/${encodeURIComponent(site)}/accounts/${encodeURIComponent(args[1]||'')}/points`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='ledger')return client.get(`/loyalty/${encodeURIComponent(site)}/ledger`);
 throw Error(`Unknown loyalty command: ${sub}`);
}
