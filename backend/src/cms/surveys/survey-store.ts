import{randomUUID}from'node:crypto'
export type Survey={id:string;siteId:string;slug:string;title:string;questions:unknown[];status:'draft'|'published'}
export type SurveyResponse={id:string;siteId:string;surveyId:string;npsScore:number;answers:Record<string,unknown>}
export interface SurveyStore{listSurveys(siteId:string):Promise<Survey[]>;upsertSurvey(s:Survey):Promise<Survey>;submitResponse(r:SurveyResponse):Promise<SurveyResponse>;getSurveyStats(siteId:string,id:string):Promise<{responses:number;promoters:number;passives:number;detractors:number;nps:number}>}
export class InMemorySurveyStore implements SurveyStore{
 surveys:Survey[]=[];responses:SurveyResponse[]=[]
 async listSurveys(s:string){return this.surveys.filter(x=>x.siteId===s)}
 async upsertSurvey(s:Survey){this.surveys=this.surveys.filter(x=>x.siteId!==s.siteId||x.slug!==s.slug);this.surveys.push(s);return s}
 async submitResponse(r:SurveyResponse){if(r.npsScore<0||r.npsScore>10)throw Error('NPS score must be 0..10');const x={...r,id:r.id||randomUUID()};this.responses.push(x);return x}
 async getSurveyStats(s:string,id:string){const rows=this.responses.filter(x=>x.siteId===s&&x.surveyId===id),promoters=rows.filter(x=>x.npsScore>=9).length,detractors=rows.filter(x=>x.npsScore<=6).length,passives=rows.length-promoters-detractors;return{responses:rows.length,promoters,passives,detractors,nps:rows.length?Math.round((promoters-detractors)*100/rows.length):0}}
}
