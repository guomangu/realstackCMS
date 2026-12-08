import { API_BASE_URL, cmsGet, cmsSend } from './client-base';
export type CpNotification={id:string;kind:string;excerpt:string;readAt:string|null;createdAt:string};
const base=(siteSlug:string)=>`/api/v1/admin/sites/${encodeURIComponent(siteSlug)}/notifications`;
export const cmsAuthoringPro={
 inbox:(siteSlug:string,signal?:AbortSignal)=>cmsGet<{items:CpNotification[]}>(base(siteSlug),signal),
 markRead:(siteSlug:string,id:string)=>cmsSend<{updated:number}>('PATCH',`${base(siteSlug)}/${encodeURIComponent(id)}`,{read:true}),
 markAllRead:(siteSlug:string)=>cmsSend<{updated:number}>('POST',`${base(siteSlug)}/read-all`,{}),
 share:async(siteSlug:string,entityUid:string,docId:string)=>{const {token}=await cmsSend<{token:string}>('POST',`/api/v1/cms/${encodeURIComponent(siteSlug)}/${encodeURIComponent(entityUid)}/documents/${encodeURIComponent(docId)}/share-token`,{});return {token,url:`${API_BASE_URL.replace(/\/$/,'')}/api/v1/render/${encodeURIComponent(siteSlug)}/preview/${encodeURIComponent(token)}`}},
};
