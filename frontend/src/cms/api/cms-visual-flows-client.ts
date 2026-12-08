import { cmsGet, cmsSend } from './client-base';
const base=(slug:string)=>`/api/v1/admin/sites/${encodeURIComponent(slug)}/flows`;
export type FlowNode={id:string;type:'trigger'|'http_request'|'transform'|'condition'|'write_entity';label:string;config?:Record<string,unknown>};
export type VisualFlow={id:string;name:string;trigger:string;nodes:FlowNode[]};
export const cmsVisualFlows={
 list:(slug:string)=>cmsGet<{items:VisualFlow[];runs?:unknown[]}>(base(slug)),
 save:(slug:string,flow:Partial<VisualFlow>)=>cmsSend<VisualFlow>('POST',base(slug),flow),
 run:(slug:string,id:string,context:unknown)=>cmsSend<unknown>('POST',`${base(slug)}/${encodeURIComponent(id)}/run`,{context}),
 dryRun:(slug:string,id:string,context:unknown)=>cmsSend<unknown>('POST',`${base(slug)}/${encodeURIComponent(id)}/dry-run`,{context}),
};
