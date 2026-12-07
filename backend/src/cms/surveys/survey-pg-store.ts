import{eq,and,sql}from'drizzle-orm';import{cmsSurveys,cmsSurveyResponses}from'../../db/schema-surveys.js';import type{SurveyStore,Survey,SurveyResponse}from'./survey-store.js'
export class PgSurveyStore implements SurveyStore{
 constructor(private db:any){}
 async listSurveys(s:string):Promise<Survey[]>{return this.db.select().from(cmsSurveys).where(eq(cmsSurveys.siteId,s))}
 async upsertSurvey(s:Survey):Promise<Survey>{const x=await this.db.select().from(cmsSurveys).where(and(eq(cmsSurveys.siteId,s.siteId),eq(cmsSurveys.slug,s.slug)));if(x[0])return(await this.db.update(cmsSurveys).set(s).where(eq(cmsSurveys.id,x[0].id)).returning())[0];return(await this.db.insert(cmsSurveys).values(s).returning())[0]}
 async submitResponse(r:SurveyResponse):Promise<SurveyResponse>{if(r.npsScore<0||r.npsScore>10)throw Error('NPS score must be 0..10');return(await this.db.insert(cmsSurveyResponses).values(r).returning())[0]}
 async getSurveyStats(s:string,id:string){const r=await this.db.select({responses:sql<number>`count(*)`,promoters:sql<number>`count(*) filter(where ${cmsSurveyResponses.npsScore}>=9)`,detractors:sql<number>`count(*) filter(where ${cmsSurveyResponses.npsScore}<=6)`}).from(cmsSurveyResponses).where(and(eq(cmsSurveyResponses.siteId,s),eq(cmsSurveyResponses.surveyId,id))),n=Number(r[0]?.responses||0),p=Number(r[0]?.promoters||0),d=Number(r[0]?.detractors||0);return{responses:n,promoters:p,detractors:d,passives:n-p-d,nps:n?Math.round((p-d)*100/n):0}}
}
