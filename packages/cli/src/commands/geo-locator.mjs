export async function geoLocatorCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='list')return client.get(`/geo/${encodeURIComponent(site)}/locations`);
 if(sub==='create')return client.post(`/geo/${encodeURIComponent(site)}/locations`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='update')return client.patch(`/geo/${encodeURIComponent(site)}/locations/${encodeURIComponent(args[1]||'')}`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='remove')return client.delete(`/geo/${encodeURIComponent(site)}/locations/${encodeURIComponent(args[1]||'')}`);
 if(sub==='search')return client.get(`/geo/${encodeURIComponent(site)}/search`);
 throw Error(`Unknown geo-locator command: ${sub}`);
}
