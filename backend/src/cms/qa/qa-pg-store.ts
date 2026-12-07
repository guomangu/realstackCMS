import{eq,and,sql}from'drizzle-orm';import{cmsQuestions,cmsAnswers,cmsQaVotes}from'../../db/schema-qa.js';import type{QaStore,Question,Answer}from'./qa-store.js'
export class PgQaStore implements QaStore{
 constructor(private db:any){}
 async listQuestions(s:string):Promise<Question[]>{return this.db.select().from(cmsQuestions).where(eq(cmsQuestions.siteId,s))}
 async createQuestion(q:Question):Promise<Question>{return(await this.db.insert(cmsQuestions).values(q).returning())[0]}
 async addAnswer(a:Answer):Promise<Answer>{return(await this.db.insert(cmsAnswers).values(a).returning())[0]}
 async voteAnswer(s:string,id:string,voterHash:string,delta:number):Promise<Answer>{return this.db.transaction(async(tx:any)=>{await tx.insert(cmsQaVotes).values({siteId:s,answerId:id,voterHash,delta:delta<0?-1:1});return(await tx.update(cmsAnswers).set({votesCount:sql`${cmsAnswers.votesCount}+${delta<0?-1:1}`}).where(and(eq(cmsAnswers.siteId,s),eq(cmsAnswers.id,id))).returning())[0]})}
 async acceptAnswer(s:string,qid:string,aid:string):Promise<Question|null>{const a=(await this.db.select().from(cmsAnswers).where(and(eq(cmsAnswers.siteId,s),eq(cmsAnswers.id,aid),eq(cmsAnswers.questionId,qid))))[0];if(!a)return null;return(await this.db.update(cmsQuestions).set({acceptedAnswerId:aid}).where(and(eq(cmsQuestions.siteId,s),eq(cmsQuestions.id,qid))).returning())[0]??null}
}
