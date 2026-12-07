export async function tablesCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='list')return client.get(`/tables/${encodeURIComponent(site)}`);
 if(sub==='create')return client.post(`/tables/${encodeURIComponent(site)}`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='delete')return client.delete(`/tables/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}`);
 if(sub==='rows')return client.get(`/tables/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}/rows`);
 if(sub==='upsert')return client.put(`/tables/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}/rows`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='export')return client.get(`/tables/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}/export.csv`);
 throw Error(`Unknown tables command: ${sub}`);
}
