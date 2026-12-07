import{randomUUID}from'node:crypto'
export type PodcastShow={id:string;siteId:string;slug:string;title:string;description:string;author:string;websiteUrl:string;language:string;explicit:boolean}
export type PodcastEpisode={id:string;siteId:string;showId:string;title:string;description:string;audioUrl:string;publishedAt:Date;durationSeconds:number}
export interface PodcastStore{listShows(siteId:string):Promise<PodcastShow[]>;upsertShow(s:PodcastShow):Promise<PodcastShow>;addEpisode(e:PodcastEpisode):Promise<PodcastEpisode>;listEpisodes(siteId:string,showId:string):Promise<PodcastEpisode[]>;generateRss(siteId:string,showId:string):Promise<string>}
const esc=(x:string)=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')
const feed=(s:PodcastShow,eps:PodcastEpisode[])=>`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel><title>${esc(s.title)}</title><description>${esc(s.description)}</description><link>${esc(s.websiteUrl)}</link><language>${esc(s.language)}</language><itunes:author>${esc(s.author)}</itunes:author><itunes:explicit>${s.explicit?'true':'false'}</itunes:explicit>${eps.map(e=>`<item><title>${esc(e.title)}</title><description>${esc(e.description)}</description><enclosure url="${esc(e.audioUrl)}" type="audio/mpeg"/><pubDate>${e.publishedAt.toUTCString()}</pubDate><itunes:duration>${Math.floor(e.durationSeconds/3600)}:${String(Math.floor(e.durationSeconds/60)%60).padStart(2,'0')}:${String(e.durationSeconds%60).padStart(2,'0')}</itunes:duration></item>`).join('')}</channel></rss>`
export class InMemoryPodcastStore implements PodcastStore{
 shows:PodcastShow[]=[];episodes:PodcastEpisode[]=[]
 async listShows(s:string){return this.shows.filter(x=>x.siteId===s)}
 async upsertShow(s:PodcastShow){this.shows=this.shows.filter(x=>x.siteId!==s.siteId||x.slug!==s.slug);const x={...s,id:s.id||randomUUID()};this.shows.push(x);return x}
 async addEpisode(e:PodcastEpisode){const x={...e,id:e.id||randomUUID()};this.episodes.push(x);return x}
 async listEpisodes(s:string,id:string){return this.episodes.filter(x=>x.siteId===s&&x.showId===id).sort((a,b)=>b.publishedAt.getTime()-a.publishedAt.getTime())}
 async generateRss(s:string,id:string){const show=this.shows.find(x=>x.siteId===s&&x.id===id);if(!show)throw Error('Podcast show not found');return feed(show,await this.listEpisodes(s,id))}
}
