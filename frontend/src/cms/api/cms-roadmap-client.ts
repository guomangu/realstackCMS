import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type RoadmapItem={id:string;title:string;status:string;description?:string};export type Changelog={id:string;title:string;body?:string;publishedAt?:string};
export const listPublicRoadmap=(s:string)=>cmsGet<{items:RoadmapItem[]}>(p(`render/${e(s)}/roadmap`));
export const listPublicChangelog=(s:string)=>cmsGet<{items:Changelog[]}>(p(`render/${e(s)}/changelog`));
export const listAdminRoadmap=(s:string)=>cmsGet<{items:RoadmapItem[]}>(p(`admin/sites/${e(s)}/roadmap`));
export const upsertAdminRoadmapItem=(s:string,b:unknown)=>cmsSend<RoadmapItem>('POST',p(`admin/sites/${e(s)}/roadmap`),b);
export const listAdminChangelog=(s:string)=>cmsGet<{items:Changelog[]}>(p(`admin/sites/${e(s)}/changelog`));
export const createAdminChangelog=(s:string,b:unknown)=>cmsSend<Changelog>('POST',p(`admin/sites/${e(s)}/changelog`),b);
