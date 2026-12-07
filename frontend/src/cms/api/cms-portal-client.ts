import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type PortalProject={id:string;name:string;status:string;milestones?:{id:string;title:string;status:string}[]};
export const getPublicClientPortal=(s:string,token:string)=>cmsGet<{project:PortalProject}>(p(`render/${e(s)}/portal/${e(token)}`));
export const listAdminPortalProjects=(s:string)=>cmsGet<{items:PortalProject[]}>(p(`admin/sites/${e(s)}/portal/projects`));
export const upsertAdminPortalProject=(s:string,b:unknown)=>cmsSend<PortalProject>('POST',p(`admin/sites/${e(s)}/portal/projects`),b);
export const updatePortalMilestone=(s:string,id:string,b:unknown)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/portal/milestones/${e(id)}`),b);
