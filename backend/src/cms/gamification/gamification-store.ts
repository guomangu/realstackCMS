import{randomUUID}from'node:crypto'
export type Badge={id:string;siteId:string;slug:string;name:string;points:number;criteria:unknown}
export type UserBadge={id:string;siteId:string;badgeId:string;userEmail:string;displayName:string;awardedAt:Date}
export interface GamificationStore{listBadges(siteId:string):Promise<Badge[]>;upsertBadge(b:Badge):Promise<Badge>;awardBadge(siteId:string,badgeId:string,email:string,name:string):Promise<UserBadge>;getLeaderboard(siteId:string,limit?:number):Promise<{email:string;name:string;points:number}[]>}
export class InMemoryGamificationStore implements GamificationStore{
 badges:Badge[]=[];awards:UserBadge[]=[]
 async listBadges(s:string){return this.badges.filter(x=>x.siteId===s)}
 async upsertBadge(b:Badge){this.badges=this.badges.filter(x=>x.siteId!==b.siteId||x.slug!==b.slug);this.badges.push(b);return b}
 async awardBadge(siteId:string,badgeId:string,email:string,name:string){const old=this.awards.find(x=>x.siteId===siteId&&x.badgeId===badgeId&&x.userEmail===email);if(old)return old;const a={id:randomUUID(),siteId,badgeId,userEmail:email,displayName:name,awardedAt:new Date()};this.awards.push(a);return a}
 async getLeaderboard(s:string,limit=10){const scores=new Map<string,{email:string;name:string;points:number}>();for(const a of this.awards.filter(x=>x.siteId===s)){const b=this.badges.find(x=>x.id===a.badgeId);if(!b)continue;const row=scores.get(a.userEmail)||{email:a.userEmail,name:a.displayName,points:0};row.points+=b.points;scores.set(a.userEmail,row)}return[...scores.values()].sort((a,b)=>b.points-a.points).slice(0,limit)}
}
