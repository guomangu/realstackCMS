import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type PodcastEpisode={id:string;title:string;audioUrl:string;publishedAt?:string};
export type PodcastShow={id:string;slug:string;title:string;description:string;author:string;websiteUrl:string;language:string};
export const listPublicPodcastEpisodes=(s:string)=>cmsGet<{shows:PodcastShow[]}>(p(`render/${e(s)}/podcasts`));
export const getPublicPodcastRssUrl=(s:string,slug='show')=>`${p(`render/${e(s)}/podcasts/${e(slug)}/feed.xml`)}`;
export const listAdminPodcastEpisodes=(s:string,showId?:string)=>cmsGet<{shows:PodcastShow[];episodes:PodcastEpisode[]}>(p(`admin/sites/${e(s)}/podcasts${showId?`?showId=${e(showId)}`:''}`));
export const upsertAdminPodcastEpisode=(s:string,b:Record<string,unknown>)=>cmsSend<PodcastEpisode>('POST',p(`admin/sites/${e(s)}/podcasts`),{...b,type:'episode'});
export const createAdminPodcastShow=(s:string,b:Record<string,unknown>)=>cmsSend<PodcastShow>('POST',p(`admin/sites/${e(s)}/podcasts`),b);
