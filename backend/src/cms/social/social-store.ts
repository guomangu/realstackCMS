import{randomUUID}from'node:crypto'
export type SocialChannel={id:string;siteId:string;platform:string;name:string;config:Record<string,unknown>;active:boolean}
export type InstagramPost = { id: string; siteId: string; entityUid: string; documentId: string; platform: 'instagram'; caption: string; mediaUrl: string | null; permalink: string | null; status: 'published'; publishedAt: Date | null }
export type SocialPost={id:string;siteId:string;channelId:string;body:string;sourceUrl?:string|null;status:string;publishedAt?:Date|null;entityUid?:string;documentId?:string;platform?:string;mediaUrl?:string|null;imageUrl?:string|null}
export interface SocialStore{listChannels(siteId:string):Promise<SocialChannel[]>;createChannel(c:SocialChannel):Promise<SocialChannel>;deleteChannel(siteId:string,id:string):Promise<boolean>;listPosts(siteId:string):Promise<SocialPost[]>;createPost(p:SocialPost):Promise<SocialPost>;updatePost(siteId:string,id:string,p:Partial<SocialPost>):Promise<SocialPost|null>;deletePost(siteId:string,id:string):Promise<boolean>;publishNow(siteId:string,id:string):Promise<SocialPost|null>;listPublicFeed(siteId:string,limit?:number):Promise<SocialPost[]>}
export class InMemorySocialStore implements SocialStore{
 channels:SocialChannel[]=[];posts:SocialPost[]=[]
 async listChannels(s:string){return this.channels.filter(x=>x.siteId===s)}
 async createChannel(c:SocialChannel){const x={...c,id:c.id||randomUUID()};this.channels.push(x);return x}
 async deleteChannel(s:string,id:string){const n=this.channels.length;this.channels=this.channels.filter(x=>x.siteId!==s||x.id!==id);return this.channels.length<n}
 async listPosts(s:string){return this.posts.filter(x=>x.siteId===s)}
 async createPost(p:SocialPost){const x={...p,id:p.id||randomUUID()};this.posts.push(x);return x}
 async updatePost(s:string,id:string,p:Partial<SocialPost>){const x=this.posts.find(v=>v.siteId===s&&v.id===id);if(x)Object.assign(x,p);return x??null}
 async deletePost(s:string,id:string){const n=this.posts.length;this.posts=this.posts.filter(x=>x.siteId!==s||x.id!==id);return this.posts.length<n}
 async publishNow(s:string,id:string){return this.updatePost(s,id,{status:'published',publishedAt:new Date()})}
 async listPublicFeed(s:string,limit=20){return this.posts.filter(x=>x.siteId===s&&x.status==='published').sort((a,b)=>(b.publishedAt?.getTime()||0)-(a.publishedAt?.getTime()||0)).slice(0,Math.max(1,Math.min(100,Math.floor(limit)||20)))}
}
