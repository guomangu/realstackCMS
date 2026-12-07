import { cmsGet, cmsSend } from './client-base';
export type CmsNotification = { id: string; kind: string; excerpt?: string; readAt?: string | null; isRead?: boolean; createdAt?: string };
type Options = { handle?: string; unreadOnly?: boolean; token?: string };
const base=(siteSlug:string)=>`/api/v1/public/${encodeURIComponent(siteSlug)}/notifications`;
const auth=(token?:string)=>token?{Authorization:`Bearer ${token}`} : undefined;
export const cmsNotifications = {
 list: (siteSlug:string,opts:Options={})=>{const query=new URLSearchParams();if(opts.handle)query.set('handle',opts.handle);if(opts.unreadOnly)query.set('unreadOnly','true');return cmsGet<{items:CmsNotification[];unreadCount?:number}>(`${base(siteSlug)}${query.size?`?${query}`:''}`,undefined,{headers:auth(opts.token)});},
 markRead: (siteSlug:string,opts:{id?:string;handle?:string;token?:string})=>cmsSend<{ok:boolean}>('POST',`${base(siteSlug)}/read`,{id:opts.id,handle:opts.handle},undefined,auth(opts.token)),
};
