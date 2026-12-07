export async function importersCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='pipelines')return client.get(`/importers/${encodeURIComponent(site)}/pipelines`);
 if(sub==='create')return client.post(`/importers/${encodeURIComponent(site)}/pipelines`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='delete')return client.delete(`/importers/${encodeURIComponent(site)}/pipelines/${encodeURIComponent(args[1]||'')}`);
 if(sub==='dry-run')return client.post(`/importers/${encodeURIComponent(site)}/pipelines/${encodeURIComponent(args[1]||'')}/dry-run`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='run')return client.post(`/importers/${encodeURIComponent(site)}/pipelines/${encodeURIComponent(args[1]||'')}/run`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='jobs')return client.get(`/importers/${encodeURIComponent(site)}/jobs`);
 if(sub==='summary')return client.get(`/importers/${encodeURIComponent(site)}/summary`);
 throw Error(`Unknown importers command: ${sub}`);
}
