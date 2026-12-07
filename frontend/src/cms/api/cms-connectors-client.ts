import { cmsGet, cmsSend } from './client-base';
const e=encodeURIComponent, api=(s:string)=>`/api/v1/${s}`;
export type Connector={id:string;name:string;type:string;enabled:boolean;config?:Record<string,unknown>};
export const listPublicFederatedFeed=(slug:string)=>cmsGet<{items:{title:string;url:string;source?:string}[]}>(api(`render/${e(slug)}/federation/feed`));
export const listAdminConnectors=(slug:string)=>cmsGet<{items:Connector[]}>(api(`admin/sites/${e(slug)}/connectors`));
export const upsertAdminConnector=(slug:string,body:unknown)=>cmsSend<Connector>('POST',api(`admin/sites/${e(slug)}/connectors`),body);
export const runAdminConnector=(slug:string,id:string)=>cmsSend<unknown>('POST',api(`admin/sites/${e(slug)}/connectors/${e(id)}/run`));
export const listAdminImportRuns=(slug:string)=>cmsGet<{items:{id:string;status:string;createdAt?:string}[]}>(api(`admin/sites/${e(slug)}/connectors/import-runs`));
