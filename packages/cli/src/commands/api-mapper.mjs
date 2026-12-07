export async function apiMapperCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='list')return client.get(`/api-mappings/${encodeURIComponent(site)}`);
 if(sub==='get')return client.get(`/api-mappings/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}`);
 if(sub==='create')return client.post(`/api-mappings/${encodeURIComponent(site)}`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='update')return client.patch(`/api-mappings/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='delete')return client.delete(`/api-mappings/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}`);
 if(sub==='inspect')return client.post(`/api-mappings/${encodeURIComponent(site)}/inspect`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='preview')return client.post(`/api-mappings/${encodeURIComponent(site)}/preview`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='sync')return client.post(`/api-mappings/${encodeURIComponent(site)}/sync`,{...(args[2]?JSON.parse(args[2]):{})});
 throw Error(`Unknown api-mapper command: ${sub}`);
}
