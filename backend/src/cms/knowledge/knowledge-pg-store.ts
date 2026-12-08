import{eq,and,sql,or,ilike}from'drizzle-orm';import{cmsGlossaryTerms,cmsFaqs}from'../../db/schema-knowledge.js';import type{KnowledgeStore,GlossaryTerm,Faq}from'./knowledge-store.js'
export class PgKnowledgeStore implements KnowledgeStore{
 constructor(private db:any){}
 async listGlossary(s:string):Promise<GlossaryTerm[]>{return this.db.select().from(cmsGlossaryTerms).where(eq(cmsGlossaryTerms.siteId,s))}
 async upsertGlossary(t:GlossaryTerm):Promise<GlossaryTerm>{const x=await this.db.select().from(cmsGlossaryTerms).where(and(eq(cmsGlossaryTerms.siteId,t.siteId),eq(cmsGlossaryTerms.term,t.term)));if(x[0])return(await this.db.update(cmsGlossaryTerms).set(t).where(eq(cmsGlossaryTerms.id,x[0].id)).returning())[0];return(await this.db.insert(cmsGlossaryTerms).values(t).returning())[0]}
 async listFaqs(s:string):Promise<Faq[]>{return this.db.select().from(cmsFaqs).where(eq(cmsFaqs.siteId,s))}
 async upsertFaq(f:Faq):Promise<Faq>{if(f.id){const x=await this.db.select().from(cmsFaqs).where(eq(cmsFaqs.id,f.id));if(x[0])return(await this.db.update(cmsFaqs).set(f).where(eq(cmsFaqs.id,f.id)).returning())[0]}return(await this.db.insert(cmsFaqs).values(f).returning())[0]}
 async markFaqHelpful(s:string,id:string):Promise<Faq|null>{return(await this.db.update(cmsFaqs).set({helpfulCount:sql`${cmsFaqs.helpfulCount}+1`}).where(and(eq(cmsFaqs.siteId,s),eq(cmsFaqs.id,id))).returning())[0]??null}
 async searchKnowledge(s:string,q:string,limit=50){const pattern=`%${q.trim().replace(/[%_]/g,'\\$&')}%`,size=Math.max(1,Math.min(200,limit));if(!q.trim())return{terms:[],faqs:[]};const[terms,faqs]=await Promise.all([this.db.select().from(cmsGlossaryTerms).where(and(eq(cmsGlossaryTerms.siteId,s),or(ilike(cmsGlossaryTerms.term,pattern),ilike(cmsGlossaryTerms.definition,pattern)))).limit(size),this.db.select().from(cmsFaqs).where(and(eq(cmsFaqs.siteId,s),or(ilike(cmsFaqs.question,pattern),ilike(cmsFaqs.answer,pattern)))).limit(size)]);return{terms,faqs}}
}
