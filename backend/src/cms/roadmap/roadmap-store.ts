import{randomUUID}from'node:crypto'
export type RoadmapItem={id:string;siteId:string;title:string;description?:string|null;status:'planned'|'in_progress'|'shipped';votesCount:number}
export type ChangelogEntry={id:string;siteId:string;version:string;title:string;bodyMarkdown:string;tag:'feature'|'fix'|'improvement';publishedAt:Date}
export interface RoadmapStore{listItems(siteId:string):Promise<RoadmapItem[]>;upsertItem(i:RoadmapItem):Promise<RoadmapItem>;voteItem(siteId:string,id:string,voterHash:string):Promise<RoadmapItem>;listChangelog(siteId:string):Promise<ChangelogEntry[]>;createChangelog(e:ChangelogEntry):Promise<ChangelogEntry>}
export class InMemoryRoadmapStore implements RoadmapStore{
 items:RoadmapItem[]=[];votes=new Set<string>();changelog:ChangelogEntry[]=[]
 async listItems(s:string){return this.items.filter(x=>x.siteId===s)}
 async upsertItem(i:RoadmapItem){const x={...i,id:i.id||randomUUID()};this.items=this.items.filter(v=>v.id!==x.id);this.items.push(x);return x}
 async voteItem(s:string,id:string,voterHash:string){const i=this.items.find(x=>x.siteId===s&&x.id===id);if(!i)throw Error('Roadmap item not found');const k=`${id}:${voterHash}`;if(this.votes.has(k))throw Error('Already voted');this.votes.add(k);i.votesCount++;return i}
 async listChangelog(s:string){return this.changelog.filter(x=>x.siteId===s).sort((a,b)=>b.publishedAt.getTime()-a.publishedAt.getTime())}
 async createChangelog(e:ChangelogEntry){const x={...e,id:e.id||randomUUID()};this.changelog.push(x);return x}
}
