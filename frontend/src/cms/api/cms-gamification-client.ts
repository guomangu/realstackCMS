import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Badge={id:string;name:string;description?:string};export type Leader={id:string;name:string;points:number};
export const getPublicLeaderboard=(s:string)=>cmsGet<{items:Leader[]}>(p(`render/${e(s)}/leaderboard`));
export const getPublicBadges=(s:string)=>cmsGet<{items:Badge[]}>(p(`render/${e(s)}/badges`));
export const listAdminBadges=(s:string)=>cmsGet<{items:Badge[]}>(p(`admin/sites/${e(s)}/badges`));
export const upsertAdminBadge=(s:string,b:unknown)=>cmsSend<Badge>('POST',p(`admin/sites/${e(s)}/badges`),b);
