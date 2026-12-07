import{eq,and,desc}from'drizzle-orm';import{cmsSocialChannels,cmsSocialPosts}from'../../db/schema-social.js';import type{SocialStore,SocialChannel,SocialPost}from'./social-store.js'
export class PgSocialStore implements SocialStore{
 constructor(private db:any){}
 async listChannels(s:string):Promise<SocialChannel[]>{return this.db.select().from(cmsSocialChannels).where(eq(cmsSocialChannels.siteId,s))}
 async createChannel(c:SocialChannel):Promise<SocialChannel>{return(await this.db.insert(cmsSocialChannels).values(c).returning())[0]}
 async deleteChannel(s:string,id:string){return(await this.db.delete(cmsSocialChannels).where(and(eq(cmsSocialChannels.siteId,s),eq(cmsSocialChannels.id,id))).returning()).length>0}
 async listPosts(s:string):Promise<SocialPost[]>{return this.db.select().from(cmsSocialPosts).where(eq(cmsSocialPosts.siteId,s))}
 async createPost(p:SocialPost):Promise<SocialPost>{return(await this.db.insert(cmsSocialPosts).values(p).returning())[0]}
 async updatePost(s:string,id:string,p:Partial<SocialPost>):Promise<SocialPost|null>{return(await this.db.update(cmsSocialPosts).set(p).where(and(eq(cmsSocialPosts.siteId,s),eq(cmsSocialPosts.id,id))).returning())[0]??null}
 async deletePost(s:string,id:string){return(await this.db.delete(cmsSocialPosts).where(and(eq(cmsSocialPosts.siteId,s),eq(cmsSocialPosts.id,id))).returning()).length>0}
 async publishNow(s:string,id:string):Promise<SocialPost|null>{return this.updatePost(s,id,{status:'published',publishedAt:new Date()})}
 async listPublicFeed(s:string,limit=20):Promise<SocialPost[]>{return this.db.select().from(cmsSocialPosts).where(and(eq(cmsSocialPosts.siteId,s),eq(cmsSocialPosts.status,'published'))).orderBy(desc(cmsSocialPosts.publishedAt)).limit(limit)}
}
