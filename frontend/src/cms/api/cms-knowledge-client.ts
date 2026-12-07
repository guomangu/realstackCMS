import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type KnowledgeItem={id:string;term:string;definition:string;question?:string;answer?:string};
export const listPublicGlossary=(s:string)=>cmsGet<{items:KnowledgeItem[]}>(p(`render/${e(s)}/glossary`));
export const listPublicFaq=(s:string)=>cmsGet<{items:KnowledgeItem[]}>(p(`render/${e(s)}/faq`));
export const listAdminKnowledge=(s:string)=>cmsGet<{items:KnowledgeItem[]}>(p(`admin/sites/${e(s)}/knowledge`));
export const upsertAdminKnowledge=(s:string,b:unknown)=>cmsSend<KnowledgeItem>('POST',p(`admin/sites/${e(s)}/knowledge`),b);
