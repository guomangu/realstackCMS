import{randomUUID}from'node:crypto'
export type Question={id:string;siteId:string;title:string;body:string;authorEmail:string;acceptedAnswerId?:string|null}
export type Answer={id:string;siteId:string;questionId:string;body:string;authorEmail:string;votesCount:number}
export interface QaStore{listQuestions(siteId:string):Promise<Question[]>;getQuestionById(siteId:string,id:string):Promise<Question|null>;getAnswerById(siteId:string,id:string):Promise<Answer|null>;createQuestion(q:Question):Promise<Question>;addAnswer(a:Answer):Promise<Answer>;voteAnswer(siteId:string,id:string,voterHash:string,delta:number):Promise<Answer>;acceptAnswer(siteId:string,questionId:string,answerId:string):Promise<Question|null>}
export class InMemoryQaStore implements QaStore{
 questions:Question[]=[];answers:Answer[]=[];votes=new Set<string>()
 async listQuestions(s:string){return this.questions.filter(x=>x.siteId===s)}
 async getQuestionById(s:string,id:string){return this.questions.find(x=>x.siteId===s&&x.id===id)??null}
 async getAnswerById(s:string,id:string){return this.answers.find(x=>x.siteId===s&&x.id===id)??null}
 async createQuestion(q:Question){const x={...q,id:q.id||randomUUID()};this.questions.push(x);return x}
 async addAnswer(a:Answer){if(!this.questions.some(q=>q.siteId===a.siteId&&q.id===a.questionId))throw Error('QA_QUESTION_NOT_FOUND');const x={...a,id:a.id||randomUUID(),votesCount:0};this.answers.push(x);return x}
 async voteAnswer(s:string,id:string,voterHash:string,delta:number){const a=this.answers.find(x=>x.siteId===s&&x.id===id);if(!a)throw Error('QA_ANSWER_NOT_FOUND');const k=`${id}:${voterHash}`;if(this.votes.has(k))throw Error('QA_DUPLICATE_VOTE');this.votes.add(k);a.votesCount+=delta<0?-1:1;return a}
 async acceptAnswer(s:string,qid:string,aid:string){const q=this.questions.find(x=>x.siteId===s&&x.id===qid),a=this.answers.find(x=>x.siteId===s&&x.id===aid&&x.questionId===qid);if(!q||!a)return null;q.acceptedAnswerId=aid;return q}
}
