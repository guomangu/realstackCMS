export async function consentCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='config')return client.get(`/consent/${encodeURIComponent(site)}/config`);
 if(sub==='configure')return client.put(`/consent/${encodeURIComponent(site)}/config`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='records')return client.get(`/consent/${encodeURIComponent(site)}/records`);
 if(sub==='choice')return client.post(`/consent/${encodeURIComponent(site)}/choices`,{...(args[1]?JSON.parse(args[1]):{})});
 throw Error(`Unknown consent command: ${sub}`);
}
