import { cmsSend } from './client-base';
const base=(slug:string)=>`/api/v1/admin/sites/${encodeURIComponent(slug)}/craft-pro`;
export const cmsCraftProOps={
 moveEntry:(slug:string,id:string,position:number)=>cmsSend('PATCH',`${base(slug)}/entries/${encodeURIComponent(id)}/position`,{position}),
 saveInline:(slug:string,id:string,data:Record<string,unknown>)=>cmsSend('PATCH',`${base(slug)}/entries/${encodeURIComponent(id)}`,{data}),
 uploadAssets:(slug:string,files:File[])=>Promise.all(files.map(file=>import('./cms-media-client').then(({cmsMedia})=>cmsMedia.upload(slug,file,file.name)))),
};
