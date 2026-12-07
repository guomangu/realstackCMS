export async function onboardingCommand({client,sub,args=[]}){
 const site=args[0];if(!site)throw Error('siteSlug required');
 if(sub==='list')return client.get(`/onboarding/${encodeURIComponent(site)}/tours`);
 if(sub==='create')return client.post(`/onboarding/${encodeURIComponent(site)}/tours`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='update')return client.patch(`/onboarding/${encodeURIComponent(site)}/tours/${encodeURIComponent(args[1]||'')}`,{...(args[2]?JSON.parse(args[2]):{})});
 if(sub==='delete')return client.delete(`/onboarding/${encodeURIComponent(site)}/tours/${encodeURIComponent(args[1]||'')}`);
 if(sub==='progress')return client.get(`/onboarding/${encodeURIComponent(site)}/tours/${encodeURIComponent(args[1]||'')}/progress`);
 if(sub==='advance')return client.post(`/onboarding/${encodeURIComponent(site)}/tours/${encodeURIComponent(args[1]||'')}/advance`,{});
 throw Error(`Unknown onboarding command: ${sub}`);
}
