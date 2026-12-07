export async function webhookPortalCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='topics')return client.get(`/webhooks/${encodeURIComponent(site)}/topics`);
 if(sub==='deliveries')return client.get(`/webhooks/${encodeURIComponent(site)}/deliveries`);
 if(sub==='replay')return client.post(`/webhooks/${encodeURIComponent(site)}/deliveries/${encodeURIComponent(args[1]||'')}/replay`,{});
 throw Error(`Unknown webhook-portal command: ${sub}`);
}
