import{randomUUID}from'node:crypto'
export type GlossaryTerm={id:string;siteId:string;term:string;definition:string;category?:string|null;parentId?:string|null}
export type Faq={id:string;siteId:string;question:string;answer:string;category?:string|null;helpfulCount:number}
export interface KnowledgeStore{listGlossary(siteId:string):Promise<GlossaryTerm[]>;upsertGlossary(t:GlossaryTerm):Promise<GlossaryTerm>;listFaqs(siteId:string):Promise<Faq[]>;upsertFaq(f:Faq):Promise<Faq>;markFaqHelpful(siteId:string,id:string):Promise<Faq|null>;searchKnowledge(siteId:string,query:string,limit?:number):Promise<{terms:GlossaryTerm[];faqs:Faq[]}>}
export class InMemoryKnowledgeStore implements KnowledgeStore{
 terms:GlossaryTerm[]=[];faqs:Faq[]=[]
 async listGlossary(s:string){return this.terms.filter(x=>x.siteId===s)}
 async upsertGlossary(t:GlossaryTerm){const x={...t,id:t.id||randomUUID()};this.terms=this.terms.filter(a=>a.siteId!==x.siteId||a.term!==x.term);this.terms.push(x);return x}
 async listFaqs(s:string){return this.faqs.filter(x=>x.siteId===s)}
 async upsertFaq(f:Faq){const x={...f,id:f.id||randomUUID()};this.faqs=this.faqs.filter(a=>a.id!==x.id);this.faqs.push(x);return x}
 async markFaqHelpful(s:string,id:string){const f=this.faqs.find(x=>x.siteId===s&&x.id===id);if(f)f.helpfulCount++;return f??null}
 async searchKnowledge(s:string,q:string,limit=50){const term=q.trim().toLowerCase(),max=Math.max(1,Math.min(200,limit));return{terms:this.terms.filter(x=>x.siteId===s&&`${x.term} ${x.definition} ${x.category??''}`.toLowerCase().includes(term)).slice(0,max),faqs:this.faqs.filter(x=>x.siteId===s&&`${x.question} ${x.answer} ${x.category??''}`.toLowerCase().includes(term)).slice(0,max)}}
}
