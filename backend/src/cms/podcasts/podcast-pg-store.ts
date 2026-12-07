import{eq,and,desc}from'drizzle-orm';import{cmsPodcastShows,cmsPodcastEpisodes}from'../../db/schema-podcasts.js';import{InMemoryPodcastStore,type PodcastStore,type PodcastShow,type PodcastEpisode}from'./podcast-store.js'
export class PgPodcastStore implements PodcastStore{
 constructor(private db:any){}
 async listShows(s:string):Promise<PodcastShow[]>{return this.db.select().from(cmsPodcastShows).where(eq(cmsPodcastShows.siteId,s))}
 async upsertShow(s:PodcastShow):Promise<PodcastShow>{const x=await this.db.select().from(cmsPodcastShows).where(and(eq(cmsPodcastShows.siteId,s.siteId),eq(cmsPodcastShows.slug,s.slug)));if(x[0])return(await this.db.update(cmsPodcastShows).set(s).where(eq(cmsPodcastShows.id,x[0].id)).returning())[0];return(await this.db.insert(cmsPodcastShows).values(s).returning())[0]}
 async addEpisode(e:PodcastEpisode):Promise<PodcastEpisode>{return(await this.db.insert(cmsPodcastEpisodes).values(e).returning())[0]}
 async listEpisodes(s:string,id:string):Promise<PodcastEpisode[]>{return this.db.select().from(cmsPodcastEpisodes).where(and(eq(cmsPodcastEpisodes.siteId,s),eq(cmsPodcastEpisodes.showId,id))).orderBy(desc(cmsPodcastEpisodes.publishedAt))}
 async generateRss(s:string,id:string){const show=(await this.db.select().from(cmsPodcastShows).where(and(eq(cmsPodcastShows.siteId,s),eq(cmsPodcastShows.id,id))))[0];if(!show)throw Error('Podcast show not found');const m=new InMemoryPodcastStore();m.shows=[show];m.episodes=await this.listEpisodes(s,id);return m.generateRss(s,id)}
}
