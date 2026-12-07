import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type PodcastEpisode={id:string;title:string;audioUrl:string;publishedAt?:string};
export const listPublicPodcastEpisodes=(s:string)=>cmsGet<{items:PodcastEpisode[]}>(p(`render/${e(s)}/podcasts/episodes`));
export const getPublicPodcastRssUrl=(s:string)=>`${p(`render/${e(s)}/podcasts/rss.xml`)}`;
export const listAdminPodcastEpisodes=(s:string)=>cmsGet<{items:PodcastEpisode[]}>(p(`admin/sites/${e(s)}/podcasts/episodes`));
export const upsertAdminPodcastEpisode=(s:string,b:unknown)=>cmsSend<PodcastEpisode>('POST',p(`admin/sites/${e(s)}/podcasts/episodes`),b);
