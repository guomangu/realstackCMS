export const normalizePodcastPlayerNode=(n={})=>({...n,type:'ui.podcast_player',props:{...(n.props||{})}})
export const normalizePodcastFeed=(feed)=>String(feed||'').replace(/^\uFEFF/,'').trim()
