export async function flowsCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='list')return client.get(`/visual-flows/${encodeURIComponent(site)}`);
 if(sub==='get')return client.get(`/visual-flows/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}`);
 if(sub==='create')return client.post(`/visual-flows/${encodeURIComponent(site)}`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='update')return client.patch(`/visual-flows/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='delete')return client.delete(`/visual-flows/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}`);
 if(sub==='run')return client.post(`/visual-flows/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}/run`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='runs')return client.get(`/visual-flows/${encodeURIComponent(site)}/${encodeURIComponent(args[1]||'')}/runs`);
 throw Error(`Unknown flows command: ${sub}`);
}
