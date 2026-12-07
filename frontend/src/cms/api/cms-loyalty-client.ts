import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type LoyaltyWallet={points:number;rewards?:{id:string;name:string;points:number}[]};export type GiftCard={id:string;code?:string;balanceCents:number;status?:string};
export const getPublicLoyaltyWallet=(s:string)=>cmsGet<LoyaltyWallet>(p(`render/${e(s)}/loyalty/wallet`));
export const redeemPublicLoyaltyReward=(s:string,id:string)=>cmsSend<unknown>('POST',p(`render/${e(s)}/loyalty/rewards/${e(id)}/redeem`));
export const checkPublicGiftCard=(s:string,code:string)=>cmsGet<GiftCard>(p(`render/${e(s)}/loyalty/gift-cards/${e(code)}`));
export const listAdminGiftCards=(s:string)=>cmsGet<{items:GiftCard[]}>(p(`admin/sites/${e(s)}/loyalty/gift-cards`));
export const createAdminGiftCard=(s:string,b:unknown)=>cmsSend<GiftCard>('POST',p(`admin/sites/${e(s)}/loyalty/gift-cards`),b);
