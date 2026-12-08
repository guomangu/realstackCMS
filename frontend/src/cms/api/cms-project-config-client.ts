import { cmsGet, cmsSend } from './client-base';

const base=(siteSlug:string)=>`/api/v1/admin/sites/${encodeURIComponent(siteSlug)}/project-config`;
export const cmsProjectConfig={
  get:(siteSlug:string,signal?:AbortSignal)=>cmsGet<Record<string,unknown>>(base(siteSlug),signal),
  diff:(siteSlug:string,config:unknown,signal?:AbortSignal)=>cmsSend<unknown>('POST',`${base(siteSlug)}/diff`,{config},signal),
  apply:(siteSlug:string,config:unknown,signal?:AbortSignal)=>cmsSend<unknown>('POST',`${base(siteSlug)}/apply`,{config},signal),
};
