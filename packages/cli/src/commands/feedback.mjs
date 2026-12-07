export async function feedbackCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='list')return client.get(`/feedback/${encodeURIComponent(site)}/posts`);
 if(sub==='create')return client.post(`/feedback/${encodeURIComponent(site)}/posts`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='status')return client.patch(`/feedback/${encodeURIComponent(site)}/posts/${encodeURIComponent(args[1]||'')}`,{...(args[1]?JSON.parse(args[1]):{})});
 if(sub==='remove')return client.delete(`/feedback/${encodeURIComponent(site)}/posts/${encodeURIComponent(args[1]||'')}`);
 if(sub==='vote')return client.post(`/feedback/${encodeURIComponent(site)}/posts/${encodeURIComponent(args[1]||'')}/vote`,{...(args[1]?JSON.parse(args[1]):{})});
 throw Error(`Unknown feedback command: ${sub}`);
}
