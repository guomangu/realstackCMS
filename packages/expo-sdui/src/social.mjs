export const normalizeSocialFeedNode=(n={})=>({...n,type:'ui.social_feed',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||20)}})
export const normalizeSocialPosts=(posts=[])=>posts.filter(p=>p&&p.status==='published')
