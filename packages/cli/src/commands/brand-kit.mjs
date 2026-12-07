export async function brandKitCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='get')return client.get(`/brand-kit/${encodeURIComponent(site)}`);
 if(sub==='set')return client.put(`/brand-kit/${encodeURIComponent(site)}`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='css')return client.get(`/brand-kit/${encodeURIComponent(site)}/css`);
 throw Error(`Unknown brand-kit command: ${sub}`);
}
