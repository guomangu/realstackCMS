export const normalizeDirectoryGridNode=(n={})=>({...n,type:'ui.directory_grid',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||20)}})
export const buildReviewPayload=(name,rating,comment)=>({authorName:String(name||'').trim(),rating:Math.max(1,Math.min(5,Math.round(Number(rating)||1))),comment:String(comment||'').trim()})
