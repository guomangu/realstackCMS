import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type SocialPost={id:string;body:string;sourceUrl?:string;publishedAt?:string;platform?:string;imageUrl?:string;status?:string};export type SocialAccount={id:string;platform:string;name:string;active:boolean};
export const getPublicSocialFeed=(s:string)=>cmsGet<{items:SocialPost[]}>(p(`render/${e(s)}/social/feed`));
export const listAdminSocialAccounts=(s:string)=>cmsGet<{items:SocialAccount[]}>(p(`admin/sites/${e(s)}/social/accounts`));
export const createAdminSocialPost=(s:string,b:unknown)=>cmsSend<SocialPost>('POST',p(`admin/sites/${e(s)}/social/posts`),b);
export const listAdminSocialPosts=(s:string)=>cmsGet<{items:SocialPost[]}>(p(`admin/sites/${e(s)}/social/posts`));
