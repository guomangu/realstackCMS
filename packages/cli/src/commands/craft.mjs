export async function craftCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='drafts'){const doc=args[1];if(!doc)throw Error('documentId required');return client.get(`/craft/${encodeURIComponent(site)}/drafts?documentId=${encodeURIComponent(doc)}`)}
 if(sub==='index-views'){const entity=args[1];if(!entity)throw Error('entityUid required');return client.get(`/craft/${encodeURIComponent(site)}/index-views?entityUid=${encodeURIComponent(entity)}`)}
 throw Error(`Unknown craft command: ${sub}`)
}
