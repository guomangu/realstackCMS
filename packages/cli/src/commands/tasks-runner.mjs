export async function tasksRunnerCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='definitions')return client.get(`/tasks/${encodeURIComponent(site)}/definitions`);
 if(sub==='create')return client.post(`/tasks/${encodeURIComponent(site)}/definitions`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='toggle')return client.patch(`/tasks/${encodeURIComponent(site)}/definitions/${encodeURIComponent(args[1]||'')}`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='runs')return client.get(`/tasks/${encodeURIComponent(site)}/runs`);
 if(sub==='trigger')return client.post(`/tasks/${encodeURIComponent(site)}/definitions/${encodeURIComponent(args[1]||'')}/run`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='retry')return client.post(`/tasks/${encodeURIComponent(site)}/runs/${encodeURIComponent(args[1]||'')}/retry`,{});
 if(sub==='health')return client.get(`/tasks/${encodeURIComponent(site)}/health`);
 throw Error(`Unknown tasks-runner command: ${sub}`);
}
