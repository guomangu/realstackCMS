import { cmsGet,cmsSend } from './client-base';
const e=encodeURIComponent,p=(s:string)=>`/api/v1/${s}`;
export type SiteEvent={id:string;title:string;startsAt:string;description?:string};
export const listPublicEvents=(slug:string)=>cmsGet<{items:SiteEvent[]}>(p(`render/${e(slug)}/events`));
export const submitEventRsvp=(slug:string,id:string,body:unknown)=>cmsSend<unknown>('POST',p(`render/${e(slug)}/events/${e(id)}/rsvp`),body);
export const getPublicPoll=(slug:string,id:string)=>cmsGet<{id:string;question:string;options:{id:string;label:string}[]}>(p(`render/${e(slug)}/polls/${e(id)}`));
export const votePublicPoll=(slug:string,id:string,optionId:string)=>cmsSend<unknown>('POST',p(`render/${e(slug)}/polls/${e(id)}/votes`),{optionId});
export const listAdminEvents=(slug:string)=>cmsGet<{items:SiteEvent[]}>(p(`admin/sites/${e(slug)}/events`));
export const upsertAdminEvent=(slug:string,body:unknown)=>cmsSend<SiteEvent>('POST',p(`admin/sites/${e(slug)}/events`),body);
