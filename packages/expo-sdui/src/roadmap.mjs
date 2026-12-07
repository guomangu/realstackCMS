export const normalizePublicRoadmapNode=(n={})=>({...n,type:'ui.public_roadmap',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||20)}})
export const normalizeRoadmapStatus=(s)=>['planned','in_progress','shipped'].includes(s)?s:'planned'
